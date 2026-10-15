const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");

// Razorpay Order Creation
router.post("/order", paymentController.createOrder);
router.post("/create-order", paymentController.createOrder);

// Payment Verification and Order Creation (Duplicate-protected)
router.post("/verify-and-create-order", paymentController.verifyPaymentAndCreateOrder);
router.post("/verify", paymentController.verifyPaymentAndCreateOrder);

// Payment Failure/Cancellation Callback
router.post("/failure", paymentController.handlePaymentFailure);
router.post("/payment-failed", paymentController.handlePaymentFailure);

module.exports = router;
