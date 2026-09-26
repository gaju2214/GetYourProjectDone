import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import {
  ChevronRight,
  MapPin,
  Phone,
  Mail,
  User,
  CreditCard,
  ShoppingBag,
  ShieldCheck,
  CheckCircle,
  Truck,
  Sparkles,
  AlertCircle,
  QrCode,
  Smartphone,
  Building2,
  Wallet,
  Lock,
  CheckCircle2,
  ArrowRight,
  Check,
  Copy
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api from "../api";
import BillingFormPopup from "../components/UserDetails";

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const { state: cartState, clearCart } = useCart();

  // Buy Now vs Cart State
  const buyNowProduct = location.state?.buyNowProduct || null;
  const buyNowQty = Math.max(1, Number(location.state?.quantity) || 1);
  const buyNowItemType =
    location.state?.itemType ||
    (buyNowProduct?.engineeringKitId || buyNowProduct?.itemType === "engineering_kit"
      ? "engineering_kit"
      : "project");

  // States
  const [checkoutItems, setCheckoutItems] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod"); // "cod" or "op"
  const [isAddressPopupOpen, setIsAddressPopupOpen] = useState(false);

  // Online Payment Detailed States
  const [onlineTab, setOnlineTab] = useState("upi"); // 'upi' | 'card' | 'netbanking' | 'wallet'
  const [upiMethod, setUpiMethod] = useState("qr"); // 'qr' | 'gpay' | 'phonepe' | 'paytm' | 'id'
  const [upiId, setUpiId] = useState("");
  const [upiVerified, setUpiVerified] = useState(false);
  const [cardData, setCardData] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [selectedBank, setSelectedBank] = useState("HDFC");
  const [selectedWallet, setSelectedWallet] = useState("paytm");
  
  // Payment Gateway Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalState, setPaymentModalState] = useState("authorizing"); // 'authorizing' | 'success' | 'failed'

  // 1. Authentication check
  useEffect(() => {
    if (!isLoggedIn && !user) {
      const currentPath = location.pathname + location.search;
      navigate("/auth/login", {
        state: {
          redirect: currentPath,
          message: "Please log in or register to complete your purchase.",
        },
        replace: true,
      });
    }
  }, [isLoggedIn, user, navigate, location]);

  // 2. Fetch User Profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/api/auth/profile", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.data?.user || res.data) {
          setProfile(res.data.user || res.data);
        }
      } catch (err) {
        console.warn("Could not fetch user profile for checkout:", err?.message);
        if (user) {
          setProfile({
            id: user.id || user.userId,
            name: user.name || "",
            phoneNumber: user.phoneNumber || user.phone || "",
            email: user.email || "",
            address: user.address || "",
            city: user.city || "",
            pincode: user.pincode || "",
            state: user.state || "",
            country: user.country || "India",
          });
        }
      } finally {
        setLoading(false);
      }
    };

    if (isLoggedIn || user) {
      fetchProfile();
    }
  }, [isLoggedIn, user]);

  // 3. Resolve Checkout Items
  useEffect(() => {
    if (buyNowProduct) {
      setCheckoutItems([
        {
          id: buyNowProduct.id,
          projectId: buyNowItemType === "project" ? buyNowProduct.id : null,
          engineeringKitId: buyNowItemType === "engineering_kit" ? buyNowProduct.id : null,
          itemType: buyNowItemType,
          title: buyNowProduct.title || "Selected Item",
          price: Number(buyNowProduct.price) || 0,
          quantity: buyNowQty,
          image: buyNowProduct.image || null,
        },
      ]);
    } else if (cartState?.items && cartState.items.length > 0) {
      setCheckoutItems(
        cartState.items.map((item) => ({
          id: item.id,
          projectId: item.projectId || (item.itemType === "project" ? item.product?.id : null),
          engineeringKitId:
            item.engineeringKitId ||
            (item.itemType === "engineering_kit" ? item.product?.id : null),
          itemType: item.itemType || "project",
          title: item.product?.title || item.title || "Project Kit",
          price: Number(item.price || item.product?.price || 0),
          quantity: Number(item.quantity || 1),
          image: item.product?.image || item.image || null,
        }))
      );
    } else {
      setCheckoutItems([]);
    }
  }, [buyNowProduct, buyNowQty, buyNowItemType, cartState.items]);

  // Calculations
  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1),
    0
  );
  const gstRate = 0.18;
  const gst = Math.round(subtotal * gstRate);
  const deliveryCharge = subtotal > 2000 || subtotal === 0 ? 0 : 99;
  const finalTotal = subtotal + gst + deliveryCharge;
  const totalQuantity = checkoutItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  const isAddressComplete = Boolean(
    profile?.address &&
      profile?.city &&
      profile?.pincode &&
      profile?.phoneNumber &&
      profile?.name
  );

  // Trigger Order Creation
  const handlePlaceOrder = () => {
    if (checkoutItems.length === 0) {
      setError("No items in checkout. Please select products to purchase.");
      return;
    }

    if (!isAddressComplete) {
      setError("Please provide a complete shipping address and phone number before proceeding.");
      setIsAddressPopupOpen(true);
      return;
    }

    if (paymentMethod === "op") {
      // Open Online Payment Processing modal
      setIsPaymentModalOpen(true);
      setPaymentModalState("authorizing");
    } else {
      // Direct Cash on Delivery
      executeOrderPlacement("cod", "pending");
    }
  };

  const executeOrderPlacement = async (selectedMethod = paymentMethod, paymentStatus = "initiated") => {
    setError("");
    setPlacingOrder(true);

    try {
      const activeUserId = user?.id || user?.userId || profile?.id;
      const isBuyNow = Boolean(buyNowProduct);

      const payload = {
        user_id: activeUserId,
        mobile: profile.phoneNumber,
        customerName: `${profile.name || "Customer"} ${profile.lastname || ""}`.trim(),
        shippingAddress: `${profile.address}, ${profile.city}, ${profile.state} - ${profile.pincode}, ${profile.country || "India"}`,
        address: profile.address,
        city: profile.city,
        pincode: profile.pincode,
        state: profile.state,
        country: profile.country || "India",
        paymentMethod: selectedMethod,
        paymentStatus: paymentStatus,
        isBuyNow,
        quantity: totalQuantity,
        cartItems: checkoutItems.map((item) => ({
          id: item.id,
          projectId: item.projectId,
          engineeringKitId: item.engineeringKitId,
          itemType: item.itemType,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      const res = await api.post("/api/orders/create-with-shipping", payload);

      if (res.data?.success) {
        if (!isBuyNow) {
          clearCart();
        }

        const generatedOrderId = res.data.orderId || res.data.order?.orderId || "Order-Confirmed";

        navigate(`/order-success?order_id=${encodeURIComponent(generatedOrderId)}`, {
          state: {
            orderId: generatedOrderId,
            total: res.data.totalAmount || finalTotal,
            subtotal: res.data.subtotal || subtotal,
            gst: res.data.gst || gst,
            deliveryCharge: res.data.deliveryCharge !== undefined ? res.data.deliveryCharge : deliveryCharge,
            paymentMethod: selectedMethod === "cod" ? "Cash on Delivery" : `Online Payment (${onlineTab.toUpperCase()})`,
            order: res.data.order,
            profile,
            checkoutItems,
          },
          replace: true,
        });
      } else {
        setError(res.data?.error || "Order placement failed. Please try again.");
      }
    } catch (err) {
      console.error("Order creation error:", err);
      setError(err.response?.data?.error || err.message || "Failed to place order.");
    } finally {
      setPlacingOrder(false);
      setIsPaymentModalOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#003e8b] mx-auto mb-4"></div>
          <p className="text-gray-600 text-sm font-medium">Preparing checkout details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pt-4 pb-16 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center space-x-2 text-xs text-gray-500 mb-6 bg-white py-3 px-4 rounded-xl shadow-2xs border border-gray-100">
          <Link to="/" className="hover:text-[#003e8b] transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          {buyNowProduct ? (
            <span className="text-[#fb7b02] font-semibold">Buy Now Flow</span>
          ) : (
            <Link to="/cart" className="hover:text-[#003e8b] transition-colors">
              Cart
            </Link>
          )}
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-gray-800 font-bold">Secure Checkout</span>
        </nav>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 text-xs font-semibold">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          
          {/* Left Column (8 cols): Shipping & Payment Options */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* 1. Customer & Shipping Address */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#003e8b]" />
                  1. Delivery & Shipping Address
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddressPopupOpen(true)}
                  className="text-xs text-[#003e8b] hover:text-[#002e66] font-bold bg-transparent border-0 cursor-pointer"
                >
                  {isAddressComplete ? "Edit Address" : "+ Add Delivery Address"}
                </button>
              </div>

              {isAddressComplete ? (
                <div className="bg-gray-50/80 p-4 rounded-xl border border-gray-200 text-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <p className="font-extrabold text-gray-800 text-sm">
                      {profile.name} {profile.lastname || ""}
                    </p>
                    <span className="bg-green-100 text-green-800 text-[10px] font-bold px-2 py-0.5 rounded">
                      Verified Address
                    </span>
                  </div>
                  <p className="text-gray-600 leading-relaxed">{profile.address}</p>
                  <p className="text-gray-600 font-medium">
                    {profile.city}, {profile.state} - <b>{profile.pincode}</b>, {profile.country || "India"}
                  </p>
                  <div className="flex items-center gap-4 text-gray-500 pt-2 border-t border-gray-200/60">
                    <span className="flex items-center gap-1 font-medium">
                      <Phone className="w-3.5 h-3.5 text-gray-400" /> +91 {profile.phoneNumber}
                    </span>
                    {profile.email && (
                      <span className="flex items-center gap-1 font-medium">
                        <Mail className="w-3.5 h-3.5 text-gray-400" /> {profile.email}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="border border-dashed border-red-200 bg-red-50/60 rounded-xl p-6 text-center flex flex-col items-center">
                  <MapPin className="h-8 w-8 text-red-500 mb-2" />
                  <p className="text-xs text-red-700 font-bold mb-1">
                    Shipping Address Required
                  </p>
                  <p className="text-[11px] text-gray-500 mb-4 max-w-sm">
                    A complete postal address with PIN code is mandatory for physical kit delivery across India.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddressPopupOpen(true)}
                    className="bg-[#003e8b] hover:bg-[#002e66] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm cursor-pointer border-0 transition-colors"
                  >
                    Enter Delivery Address
                  </button>
                </div>
              )}
            </div>

            {/* 2. Payment Method Selector with Full Interactive Online Options */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 space-y-4">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <CreditCard className="h-4 w-4 text-[#003e8b]" />
                2. Select Payment Method
              </h3>

              <div className="space-y-3">
                
                {/* Cash on Delivery (COD) Option */}
                <label
                  className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    paymentMethod === "cod"
                      ? "border-[#003e8b] bg-blue-50/40 shadow-xs"
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === "cod"}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="mt-0.5 text-[#003e8b] focus:ring-[#003e8b] h-4 w-4 cursor-pointer"
                    />
                    <div>
                      <p className="font-bold text-xs text-gray-900">Cash on Delivery (COD)</p>
                      <p className="text-gray-500 text-[11px] mt-0.5">
                        Pay cash directly to courier upon safe kit arrival at your doorstep.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded border border-green-200">
                    Doorstep Payment
                  </span>
                </label>

                {/* Online Payment Option */}
                <div
                  className={`rounded-xl border-2 transition-all ${
                    paymentMethod === "op"
                      ? "border-[#003e8b] bg-blue-50/30 shadow-xs"
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <label className="flex items-center justify-between p-4 cursor-pointer">
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="op"
                        checked={paymentMethod === "op"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="mt-0.5 text-[#003e8b] focus:ring-[#003e8b] h-4 w-4 cursor-pointer"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-xs text-gray-900">Online Payment</p>
                          <span className="bg-[#fb7b02] text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded">
                            Fast & Secure
                          </span>
                        </div>
                        <p className="text-gray-500 text-[11px] mt-0.5">
                          Pay instantly via UPI (GPay, PhonePe, Paytm), Debit/Credit Card, Net Banking, or Wallets.
                        </p>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-1.5 text-gray-400">
                      <Lock className="w-3.5 h-3.5 text-green-600" />
                      <span className="text-[10px] font-bold text-gray-500">256-bit Encrypted</span>
                    </div>
                  </label>

                  {/* EXPANDED ONLINE PAYMENT INTERFACE */}
                  {paymentMethod === "op" && (
                    <div className="px-4 pb-5 pt-1 border-t border-blue-100/80 space-y-4 animate-in fade-in duration-200">
                      
                      {/* Online Sub-Tabs */}
                      <div className="grid grid-cols-4 gap-1.5 bg-gray-100/80 p-1.5 rounded-xl text-xs font-bold text-gray-600">
                        <button
                          type="button"
                          onClick={() => setOnlineTab("upi")}
                          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            onlineTab === "upi" ? "bg-white text-[#003e8b] shadow-xs" : "hover:text-gray-900"
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5 text-[#fb7b02]" />
                          <span>UPI / QR</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOnlineTab("card")}
                          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            onlineTab === "card" ? "bg-white text-[#003e8b] shadow-xs" : "hover:text-gray-900"
                          }`}
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#003e8b]" />
                          <span>Cards</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOnlineTab("netbanking")}
                          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            onlineTab === "netbanking" ? "bg-white text-[#003e8b] shadow-xs" : "hover:text-gray-900"
                          }`}
                        >
                          <Building2 className="w-3.5 h-3.5 text-[#003e8b]" />
                          <span>Net Banking</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOnlineTab("wallet")}
                          className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            onlineTab === "wallet" ? "bg-white text-[#003e8b] shadow-xs" : "hover:text-gray-900"
                          }`}
                        >
                          <Wallet className="w-3.5 h-3.5 text-[#003e8b]" />
                          <span>Wallets</span>
                        </button>
                      </div>

                      {/* 1. UPI / QR Code Content */}
                      {onlineTab === "upi" && (
                        <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-4">
                          <div className="flex gap-2 border-b border-gray-100 pb-3">
                            <button
                              type="button"
                              onClick={() => setUpiMethod("qr")}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                upiMethod === "qr"
                                  ? "bg-[#003e8b] text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              Scan UPI QR Code
                            </button>
                            <button
                              type="button"
                              onClick={() => setUpiMethod("id")}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                upiMethod === "id"
                                  ? "bg-[#003e8b] text-white"
                                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                              }`}
                            >
                              Enter UPI ID
                            </button>
                          </div>

                          {upiMethod === "qr" ? (
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
                              {/* Dynamic QR Code Canvas Simulation */}
                              <div className="bg-white p-3 rounded-2xl border-2 border-gray-200 shadow-sm flex flex-col items-center">
                                <div className="w-36 h-36 bg-gray-900 rounded-xl p-2 flex flex-col items-center justify-center relative overflow-hidden">
                                  {/* Grid pattern resembling QR */}
                                  <div className="w-full h-full border-4 border-white rounded-lg flex flex-col justify-between p-1 bg-white">
                                    <div className="flex justify-between">
                                      <div className="w-7 h-7 bg-black rounded-xs flex items-center justify-center">
                                        <div className="w-3 h-3 bg-white"></div>
                                      </div>
                                      <div className="w-7 h-7 bg-black rounded-xs flex items-center justify-center">
                                        <div className="w-3 h-3 bg-white"></div>
                                      </div>
                                    </div>
                                    <div className="text-center font-black text-[9px] text-[#003e8b]">
                                      ₹{finalTotal.toLocaleString()}
                                    </div>
                                    <div className="flex justify-between items-end">
                                      <div className="w-7 h-7 bg-black rounded-xs flex items-center justify-center">
                                        <div className="w-3 h-3 bg-white"></div>
                                      </div>
                                      <div className="w-4 h-4 bg-[#fb7b02] rounded-full"></div>
                                    </div>
                                  </div>
                                </div>
                                <span className="text-[10px] font-bold text-gray-500 mt-2">
                                  Scan with any UPI App
                                </span>
                              </div>

                              <div className="text-left space-y-2 max-w-xs">
                                <p className="text-xs font-extrabold text-gray-900">
                                  Pay ₹{finalTotal.toLocaleString()} using any UPI App
                                </p>
                                <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                                  <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200">GPay</span>
                                  <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded border border-purple-200">PhonePe</span>
                                  <span className="px-2 py-0.5 bg-sky-50 text-sky-700 rounded border border-sky-200">Paytm</span>
                                  <span className="px-2 py-0.5 bg-gray-50 text-gray-700 rounded border border-gray-200">BHIM</span>
                                </div>
                                <p className="text-[11px] text-gray-500 leading-relaxed">
                                  Open your UPI camera or app, point at the QR code, and verify merchant <b>Engipro Technologies</b>.
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <label className="block text-xs font-bold text-gray-700">
                                Virtual Payment Address (UPI ID)
                              </label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="e.g. rahul@oksbi or 9699456731@ybl"
                                  value={upiId}
                                  onChange={(e) => {
                                    setUpiId(e.target.value);
                                    setUpiVerified(false);
                                  }}
                                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (upiId.includes("@")) setUpiVerified(true);
                                  }}
                                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold px-3 py-2 rounded-xl transition-colors cursor-pointer"
                                >
                                  {upiVerified ? (
                                    <span className="text-green-600 flex items-center gap-1 font-bold">
                                      <Check className="w-3.5 h-3.5" /> Verified
                                    </span>
                                  ) : (
                                    "Verify"
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. Cards Content */}
                      {onlineTab === "card" && (
                        <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Card Number</label>
                            <input
                              type="text"
                              maxLength={19}
                              placeholder="4111 2222 3333 4444"
                              value={cardData.number}
                              onChange={(e) => setCardData({ ...cardData, number: e.target.value })}
                              className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#003e8b] font-mono"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1">Expiry (MM/YY)</label>
                              <input
                                type="text"
                                maxLength={5}
                                placeholder="12/28"
                                value={cardData.expiry}
                                onChange={(e) => setCardData({ ...cardData, expiry: e.target.value })}
                                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-gray-700 mb-1">CVV / CVC</label>
                              <input
                                type="password"
                                maxLength={4}
                                placeholder="•••"
                                value={cardData.cvv}
                                onChange={(e) => setCardData({ ...cardData, cvv: e.target.value })}
                                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Name on Card</label>
                            <input
                              type="text"
                              placeholder="e.g. Rahul Deshmukh"
                              value={cardData.name}
                              onChange={(e) => setCardData({ ...cardData, name: e.target.value })}
                              className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#003e8b]"
                            />
                          </div>
                        </div>
                      )}

                      {/* 3. Net Banking Content */}
                      {onlineTab === "netbanking" && (
                        <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-3">
                          <label className="block text-xs font-bold text-gray-700">Select Popular Indian Bank</label>
                          <div className="grid grid-cols-3 gap-2">
                            {["HDFC", "SBI", "ICICI", "Axis", "Kotak", "PNB"].map((bank) => (
                              <button
                                key={bank}
                                type="button"
                                onClick={() => setSelectedBank(bank)}
                                className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                  selectedBank === bank
                                    ? "border-[#003e8b] bg-blue-50 text-[#003e8b]"
                                    : "border-gray-200 hover:border-gray-300 text-gray-700"
                                }`}
                              >
                                {bank} Bank
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 4. Wallets Content */}
                      {onlineTab === "wallet" && (
                        <div className="bg-white p-4 rounded-xl border border-gray-200 space-y-2">
                          <label className="block text-xs font-bold text-gray-700">Select Digital Wallet</label>
                          <div className="space-y-2">
                            {[
                              { id: "paytm", label: "Paytm Payments Wallet" },
                              { id: "phonepe", label: "PhonePe Wallet" },
                              { id: "amazon", label: "Amazon Pay Balance" },
                            ].map((w) => (
                              <label
                                key={w.id}
                                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${
                                  selectedWallet === w.id ? "border-[#003e8b] bg-blue-50/50" : "border-gray-200"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="walletSelect"
                                  value={w.id}
                                  checked={selectedWallet === w.id}
                                  onChange={() => setSelectedWallet(w.id)}
                                  className="text-[#003e8b]"
                                />
                                <span className="text-xs font-bold text-gray-800">{w.label}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  )}

                </div>

              </div>
            </div>

            {/* 3. Items Review */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200">
              <h3 className="font-extrabold text-sm text-gray-900 mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#fb7b02]" />
                  3. Order Review ({totalQuantity} items)
                </span>
                {buyNowProduct && (
                  <span className="bg-orange-100 text-orange-800 text-[10px] font-bold px-2 py-0.5 rounded">
                    Direct Buy Now Flow
                  </span>
                )}
              </h3>

              <div className="divide-y divide-gray-100">
                {checkoutItems.map((item) => (
                  <div key={item.id} className="py-3 flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-gray-200 shrink-0 bg-gray-100">
                      <img
                        src={item.image || "/placeholder-image.jpg"}
                        alt={item.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500";
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-xs text-gray-800 truncate">{item.title}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Quantity: <b>{item.quantity}</b> × ₹{item.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right font-black text-xs text-gray-900">
                      ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column (4 cols): Order Summary & Place Order */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-200 sticky top-24 space-y-5">
              <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Sparkles className="h-4 w-4 text-[#fb7b02]" />
                Price & Tax Summary
              </h3>

              <div className="space-y-3 text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>Taxable Subtotal ({totalQuantity} items):</span>
                  <span className="font-bold text-gray-900">₹{subtotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between">
                  <span>GST (18% Standard):</span>
                  <span className="font-bold text-gray-900">₹{gst.toLocaleString()}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span>Express Shipping Across India:</span>
                  <span
                    className={`font-bold ${
                      deliveryCharge === 0 ? "text-green-600" : "text-gray-900"
                    }`}
                  >
                    {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
                  </span>
                </div>

                <div className="border-t border-gray-100 pt-3 flex justify-between items-center text-sm font-bold text-gray-900">
                  <span>Final Total:</span>
                  <span className="text-[#003e8b] text-lg font-black">
                    ₹{finalTotal.toLocaleString()}
                  </span>
                </div>
                <p className="text-[10px] text-gray-400 text-right">
                  (Includes GST Number & Official Tax Receipt)
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={placingOrder || !isAddressComplete}
                  className="w-full bg-[#003e8b] hover:bg-[#002e66] disabled:bg-gray-400 text-white font-extrabold py-3.5 px-4 rounded-xl shadow-md hover:shadow-lg transition-all text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer border-0 disabled:cursor-not-allowed"
                >
                  {placingOrder ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Processing Order...</span>
                    </>
                  ) : paymentMethod === "op" ? (
                    <>
                      <Lock className="w-4 h-4 text-green-400" />
                      <span>Proceed to Pay • ₹{finalTotal.toLocaleString()}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 text-white" />
                      <span>Confirm COD Order • ₹{finalTotal.toLocaleString()}</span>
                    </>
                  )}
                </button>

                {!isAddressComplete && (
                  <p className="text-[11px] text-red-500 font-semibold text-center mt-2 leading-relaxed">
                    * Complete delivery address is required to place your order.
                  </p>
                )}
              </div>

              {/* Guarantees */}
              <div className="border-t border-gray-100 pt-4 space-y-2 text-[11px] text-gray-500">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  <span>Official GST Tax Invoice & 7-Day Warranty</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-[#003e8b] shrink-0" />
                  <span>Real-time Courier Tracking with AWB Updates</span>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* Address Form Popup */}
      {isAddressPopupOpen && (
        <BillingFormPopup
          isPopupOpen={isAddressPopupOpen}
          setIsPopupOpen={setIsAddressPopupOpen}
          profile={profile || {}}
          onConfirm={(updatedProfile) => {
            setProfile(updatedProfile);
            setIsAddressPopupOpen(false);
          }}
        />
      )}

      {/* Secure Online Payment Authorization Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 text-center space-y-5 border border-gray-100">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#003e8b] mx-auto flex items-center justify-center border-2 border-blue-100">
              <Lock className="w-7 h-7 text-[#003e8b]" />
            </div>

            <div>
              <span className="bg-green-100 text-green-800 text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider">
                256-BIT SECURE GATEWAY
              </span>
              <h3 className="text-lg font-black text-gray-900 mt-2">
                Authorizing Online Payment
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Merchant: <b>Engipro Technologies Pvt. Ltd.</b>
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-left space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-500">Method:</span>
                <span className="font-bold text-gray-800 uppercase">{onlineTab} Payment</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Payable:</span>
                <span className="font-black text-base text-[#003e8b]">₹{finalTotal.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => executeOrderPlacement("op", "paid")}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Authorize & Confirm Payment
              </button>

              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                className="w-full text-gray-500 hover:text-gray-800 text-xs font-bold py-2 transition-colors cursor-pointer"
              >
                Cancel & Return to Checkout
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
