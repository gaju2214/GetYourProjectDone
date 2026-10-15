import { useEffect, useRef, useState } from "react";
import { Edit, MapPin, ShieldCheck } from "lucide-react";
import BillingFormPopup from "./UserDetails";
import api from "../api";

export function OrderButton({
  onOrderComplete,
  disabled = false,
  finalTotal,
  paymentMethod,
  cartItems,
  profile,
  setError,
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [userProfile, setUserProfile] = useState(profile || null);
  const [paymentNotice, setPaymentNotice] = useState("");

  // Sync profile from parent
  useEffect(() => {
    setUserProfile(profile || null);
  }, [profile]);

  // Ensure Razorpay SDK is loaded
  const ensureRazorpayLoaded = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.querySelector('script[src*="checkout.razorpay.com"]');
      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true));
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Build order payload for backend
  const buildOrderPayload = () => {
    const totalQty =
      cartItems?.reduce((sum, item) => sum + (parseInt(item.quantity, 10) || 1), 0) || 1;

    return {
      user_id: userProfile?.id || userProfile?.user_id,
      mobile: userProfile?.phoneNumber || "9999999999",
      customerName: `${userProfile?.name || "Customer"} ${userProfile?.lastname || ""}`.trim(),
      productId: cartItems?.[0]?.projectId || cartItems?.[0]?.engineeringKitId || null,
      shippingAddress: `${userProfile?.address || ""}, ${userProfile?.city || ""}, ${userProfile?.state || ""} - ${userProfile?.pincode || ""}`,
      address: userProfile?.address || null,
      city: userProfile?.city || null,
      pincode: userProfile?.pincode || null,
      state: userProfile?.state || null,
      country: userProfile?.country || "India",
      paymentMethod,
      totalAmount: finalTotal,
      quantity: totalQty,
      profile: userProfile,
      cartItems: cartItems || [],
    };
  };

  // 👉 1. Online Payment Flow (Razorpay + Verification + Duplicate Protection)
  const handlePayment = async () => {
    if (!userProfile?.address || !userProfile?.city || !userProfile?.pincode) {
      setIsPopupOpen(true);
      return;
    }

    try {
      setIsProcessing(true);
      setPaymentNotice("");
      if (setError) setError("");

      const isLoaded = await ensureRazorpayLoaded();
      if (!isLoaded || !window.Razorpay) {
        throw new Error("Razorpay SDK could not be loaded. Please check your internet connection.");
      }

      // 1. Create order on Razorpay via backend
      const res = await api.post("/api/payment/order", {
        amount: finalTotal,
        receipt: `rcpt_${Date.now()}`,
      });

      const razorpayOrder = res.data;
      if (!razorpayOrder || !razorpayOrder.id) {
        throw new Error(razorpayOrder?.error || "Failed to create Razorpay payment order");
      }

      const razorpayKey =
        razorpayOrder.key_id ||
        import.meta.env.VITE_RAZORPAY_KEY_ID ||
        "rzp_live_RAhspXzRoHpXBN";

      const options = {
        key: razorpayKey,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency || "INR",
        name: "Get Your Project Done",
        description: `Order Payment (${cartItems?.length || 1} item${(cartItems?.length || 1) > 1 ? "s" : ""})`,
        image: "https://www.getyourprojectdone.in/favicon.ico",
        order_id: razorpayOrder.id,
        prefill: {
          name: `${userProfile?.name || ""} ${userProfile?.lastname || ""}`.trim(),
          email: userProfile?.email || "",
          contact: userProfile?.phoneNumber || "",
        },
        theme: { color: "#003e8b" },
        modal: {
          ondismiss: function () {
            setIsProcessing(false);
            setPaymentNotice("Payment window was cancelled. You can retry whenever you're ready.");
            // Notify backend about cancellation
            api.post("/api/payment/failure", {
              razorpay_order_id: razorpayOrder.id,
              error_code: "PAYMENT_CANCELLED_BY_USER",
              error_description: "User closed Razorpay modal",
              user_id: userProfile?.id,
            }).catch(() => {});
          },
        },
        handler: async function (paymentResponse) {
          try {
            console.log("🔒 Verifying payment signature with backend...", paymentResponse);
            setPaymentNotice("Verifying payment and creating your order...");

            const orderPayload = buildOrderPayload();

            // 2. Call backend verification & creation API
            const verifyRes = await api.post("/api/payment/verify-and-create-order", {
              razorpay_order_id: paymentResponse.razorpay_order_id,
              razorpay_payment_id: paymentResponse.razorpay_payment_id,
              razorpay_signature: paymentResponse.razorpay_signature,
              orderDetails: orderPayload,
            });

            if (verifyRes.data?.success) {
              console.log("🎉 Payment verified & order created successfully:", verifyRes.data);
              if (typeof onOrderComplete === "function") {
                onOrderComplete(verifyRes.data);
              }
            } else {
              throw new Error(verifyRes.data?.error || "Payment verification failed");
            }
          } catch (verifyError) {
            console.error("❌ Signature verification or order creation error:", verifyError);
            const errMsg = verifyError.response?.data?.error || verifyError.message || "Verification failed";
            if (setError) setError(errMsg);
            alert(`Payment verification notice: ${errMsg}`);
          } finally {
            setIsProcessing(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (failResponse) {
        console.error("❌ Razorpay Payment Failed:", failResponse.error);
        setIsProcessing(false);
        setPaymentNotice(`Payment Failed: ${failResponse.error?.description || "Transaction failed"}`);
        api.post("/api/payment/failure", {
          razorpay_order_id: razorpayOrder.id,
          error_code: failResponse.error?.code,
          error_description: failResponse.error?.description,
          user_id: userProfile?.id,
        }).catch(() => {});
      });

      rzp.open();
    } catch (error) {
      console.error("Payment initiation error:", error);
      setIsProcessing(false);
      const errMsg = error.response?.data?.error || error.message || "Payment initiation failed";
      if (setError) setError(errMsg);
      alert(errMsg);
    }
  };

  // 👉 2. Cash on Delivery (COD) Flow
  const handleCODOrder = async () => {
    if (!userProfile?.address || !userProfile?.city || !userProfile?.pincode) {
      setIsPopupOpen(true);
      return;
    }

    try {
      setIsProcessing(true);
      setPaymentNotice("");
      if (setError) setError("");

      const payload = buildOrderPayload();
      console.log("📦 Submitting COD Order:", payload);

      const orderRes = await api.post("/api/orders/create-with-shipping", payload);

      if (orderRes.data?.success) {
        console.log("✅ COD Order placed successfully:", orderRes.data);
        if (typeof onOrderComplete === "function") {
          onOrderComplete(orderRes.data);
        }
      } else {
        throw new Error(orderRes.data?.error || "Order placement failed");
      }
    } catch (error) {
      console.error("❌ COD order error:", error);
      const errMsg = error.response?.data?.error || error.message || "Failed to place COD order";
      if (setError) setError(errMsg);
      alert(errMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full">
      {userProfile?.address && userProfile?.city && userProfile?.pincode ? (
        <div className="order-summary bg-white border border-gray-200 p-4 rounded-lg shadow-xs">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
            <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
              <MapPin size={14} className="text-[#003e8b]" /> Delivery Address
            </span>
            <button
              type="button"
              className="text-[11px] font-semibold text-[#003e8b] hover:underline flex items-center gap-1 cursor-pointer"
              onClick={() => setIsPopupOpen(true)}
            >
              <Edit size={12} /> Edit
            </button>
          </div>

          <p className="text-xs text-gray-600 truncate mb-1">
            {userProfile.address}
          </p>
          <p className="text-[11px] text-gray-400">
            {userProfile.city}, {userProfile.state} - <strong>{userProfile.pincode}</strong>
          </p>

          <div className="mt-4">
            {paymentMethod === "op" ? (
              <button
                type="button"
                className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm"
                onClick={handlePayment}
                disabled={disabled || isProcessing}
              >
                <ShieldCheck size={16} />
                {isProcessing ? "Processing Payment..." : `Pay Now ₹${finalTotal?.toLocaleString()}`}
              </button>
            ) : (
              <button
                type="button"
                className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm"
                onClick={handleCODOrder}
                disabled={disabled || isProcessing}
              >
                {isProcessing ? "Confirming Order..." : "Place Cash on Delivery Order"}
              </button>
            )}
          </div>

          {paymentNotice && (
            <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded mt-2 text-center border border-amber-200">
              {paymentNotice}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="w-full bg-[#003e8b] hover:bg-[#002e66] text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer text-xs sm:text-sm"
          onClick={() => setIsPopupOpen(true)}
        >
          <MapPin size={16} /> Add Delivery Address to Checkout
        </button>
      )}

      {/* Address Edit / Entry Popup */}
      <BillingFormPopup
        isPopupOpen={isPopupOpen}
        setIsPopupOpen={setIsPopupOpen}
        profile={userProfile}
        onConfirm={(updatedProfile) => {
          setUserProfile(updatedProfile);
          setIsPopupOpen(false);
        }}
      />
    </div>
  );
}
export default OrderButton;
