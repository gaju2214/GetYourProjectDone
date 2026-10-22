const Razorpay = require("razorpay");
const crypto = require("crypto");
const { Order, OrderItem, CartItem, Project, EngineeringKit, User } = require("../models");
const generateOrderId = require("../utils/generateOrderId");
const shiprocketService = require("../services/shiprocketService");

/**
 * Initialize Razorpay instance safely
 */
function getRazorpayInstance() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error("Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) not set in environment");
  }

  return new Razorpay({ key_id, key_secret });
}

/**
 * 1. Create Razorpay Order
 * POST /api/payment/order (or /api/payment/create-order)
 */
exports.createOrder = async (req, res) => {
  try {
    const { amount, receipt } = req.body;

    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      return res.status(400).json({ success: false, error: "Invalid payment amount" });
    }

    const razorpay = getRazorpayInstance();

    const options = {
      amount: Math.round(parseFloat(amount) * 100), // amount in paise
      currency: "INR",
      receipt: receipt || `rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    console.log("💳 Razorpay Order Created:", { id: order.id, amount: order.amount });

    res.json({
      success: true,
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("❌ Razorpay Order Creation Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Failed to create Razorpay order",
    });
  }
};

/**
 * 2. Verify Razorpay Payment Signature, Prevent Duplicates, Create Order, and Trigger Shiprocket Shipping
 * POST /api/payment/verify-and-create-order
 */
exports.verifyPaymentAndCreateOrder = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderDetails,
    } = req.body;

    // Validate signature input parameters
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: "Missing payment verification parameters (order_id, payment_id, signature)",
      });
    }

    // 1️⃣ Razorpay Signature Verification
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        error: "Razorpay secret key is not configured on server",
      });
    }

    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      console.error("❌ Invalid Razorpay signature:", {
        expected: generatedSignature,
        received: razorpay_signature,
      });
      return res.status(400).json({
        success: false,
        error: "Payment signature verification failed. Untrusted payment details.",
      });
    }

    console.log("✅ Razorpay payment verified successfully for payment_id:", razorpay_payment_id);

    // 2️⃣ Duplicate Payment Protection
    const existingOrder = await Order.findOne({
      where: { razorpay_payment_id },
      include: [{ model: OrderItem, as: "OrderItems" }],
    });

    if (existingOrder) {
      console.log("⚠️ Duplicate payment detected - order already exists:", existingOrder.orderId);
      return res.status(200).json({
        success: true,
        message: "Order already processed for this payment",
        order: existingOrder,
        orderId: existingOrder.orderId,
        isDuplicate: true,
      });
    }

    // 3️⃣ Extract order information
    const data = orderDetails || req.body;
    const {
      user_id,
      mobile,
      customer_phone,
      customerName,
      customer_name,
      shippingAddress,
      billing_address,
      billing_city,
      billing_state,
      billing_pincode,
      billing_country,
      address,
      city,
      pincode,
      state,
      country = "India",
      totalAmount,
      total_amount,
      cartItems = [],
      order_items = [],
      profile,
    } = data;

    const orderId = generateOrderId();

    // Determine normalized address & customer details
    let finalAddress = address || billing_address || profile?.address || shippingAddress || "Default Address";
    let finalCity = city || billing_city || profile?.city || "Mumbai";
    let finalPincode = pincode || billing_pincode || profile?.pincode || "400001";
    let finalState = state || billing_state || profile?.state || "Maharashtra";
    let finalCountry = country || billing_country || profile?.country || "India";
    let finalPhone = mobile || customer_phone || profile?.phoneNumber || "9999999999";
    let finalCustomerName = customerName || customer_name || `${profile?.name || "Customer"} ${profile?.lastname || ""}`.trim();
    let finalItems = cartItems.length > 0 ? cartItems : order_items;
    let finalTotal = totalAmount || total_amount || (finalItems.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0));

    // 4️⃣ Create Order in Database
    const newOrder = await Order.create({
      orderId,
      user_id: user_id || profile?.id || null,
      mobile: finalPhone,
      customerName: finalCustomerName,
      productId: finalItems?.[0]?.projectId || finalItems?.[0]?.engineeringKitId || finalItems?.[0]?.product_id || null,
      shippingAddress: shippingAddress || `${finalAddress}, ${finalCity}, ${finalState} - ${finalPincode}`,
      address: finalAddress,
      city: finalCity,
      pincode: finalPincode,
      state: finalState,
      country: finalCountry,
      paymentMethod: "online",
      totalAmount: finalTotal,
      status: "confirmed",
      paymentStatus: "paid",
      quantity: finalItems.reduce((sum, item) => sum + (item.quantity || 1), 0) || 1,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      order_source: "manual",
    });

    // 5️⃣ Create OrderItems
    if (finalItems && finalItems.length > 0) {
      for (const item of finalItems) {
        const isKit = item.itemType === "engineering_kit" || !!item.engineeringKitId;
        await OrderItem.create({
          orderId: newOrder.orderId,
          itemType: isKit ? "engineering_kit" : "project",
          projectId: isKit ? null : (item.projectId || item.product_id || item.id),
          engineeringKitId: isKit ? (item.engineeringKitId || item.product_id || item.id) : null,
          quantity: item.quantity || 1,
          price: item.price || 0,
        });
      }
      console.log(`✅ Saved ${finalItems.length} order items for order ${orderId}`);
    }

    // 6️⃣ Clear User Cart
    if (user_id || profile?.id) {
      try {
        const clearUserId = user_id || profile?.id;
        await CartItem.destroy({
          where: { userId: clearUserId },
        });
        console.log(`🧹 Cart cleared for user: ${clearUserId}`);
      } catch (cartErr) {
        console.warn("Could not clear cart:", cartErr.message);
      }
    }

    // 7️⃣ Shiprocket Integration: Order Creation & AWB Generation
    let shiprocketResult = null;
    try {
      const srOrder = await shiprocketService.createShiprocketOrder({
        orderId,
        customerName: newOrder.customerName,
        mobile: newOrder.mobile,
        email: customer_email || profile?.email || "kalyanikadam77013@gmail.com",
        address: finalAddress,
        city: finalCity,
        state: finalState,
        pincode: finalPincode,
        country: finalCountry,
        items: finalItems,
        totalAmount: newOrder.totalAmount,
        paymentMethod: "online",
      });

      shiprocketResult = srOrder;

      // Update Order with Shiprocket IDs
      await newOrder.update({
        shiprocket_order_id: srOrder.shiprocket_order_id,
        shiprocket_shipment_id: srOrder.shiprocket_shipment_id,
      });

      // Attempt AWB Generation
      if (srOrder.shiprocket_shipment_id) {
        try {
          const awbResult = await shiprocketService.generateAWB(srOrder.shiprocket_shipment_id);
          if (awbResult.success && awbResult.awb_code) {
            await newOrder.update({
              shiprocket_awb: awbResult.awb_code,
              courier_name: awbResult.courier_name || "Shiprocket Express",
              tracking_url: `https://shiprocket.co//tracking/${awbResult.awb_code}`,
            });
            shiprocketResult.awb = awbResult;
            console.log(`✅ AWB Generated for order ${orderId}: ${awbResult.awb_code}`);
          }
        } catch (awbErr) {
          console.warn("⚠️ Shiprocket AWB generation deferred:", awbErr.message);
        }
      }
    } catch (srErr) {
      console.error("⚠️ Shiprocket shipping creation notice:", srErr.message);
      // Do NOT fail the response since customer payment is already confirmed!
      await newOrder.update({ status: "shipping_pending" });
    }

    res.status(201).json({
      success: true,
      message: "Payment verified and order placed successfully",
      order: newOrder,
      orderId: newOrder.orderId,
      shiprocket: shiprocketResult,
    });
  } catch (error) {
    console.error("❌ Payment verification & order creation failed:", error);
    res.status(500).json({
      success: false,
      error: "Failed to complete order after payment verification",
      details: error.message,
    });
  }
};

/**
 * 3. Handle Payment Failure / Cancellation
 * POST /api/payment/failure
 */
exports.handlePaymentFailure = async (req, res) => {
  try {
    const { razorpay_order_id, error_code, error_description, user_id } = req.body;
    console.warn("⚠️ Razorpay Payment Failed / Cancelled:", {
      razorpay_order_id,
      error_code,
      error_description,
      user_id,
    });

    res.json({
      success: true,
      message: "Payment failure recorded",
      status: "failed",
    });
  } catch (error) {
    console.error("Error logging payment failure:", error);
    res.status(500).json({ success: false, error: "Failed to record payment failure" });
  }
};
