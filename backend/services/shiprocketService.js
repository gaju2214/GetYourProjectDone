const axios = require("axios");

const SHIPROCKET_API_BASE = "https://apiv2.shiprocket.in/v1/external";

// In-memory token cache
let cachedToken = null;
let tokenExpiresAt = 0;

/**
 * Authenticates with Shiprocket or returns cached token (valid for ~24 hours)
 */
async function getShiprocketToken(forceRefresh = false) {
  // 1. If explicit manual token provided in env, use it
  if (process.env.SHIPROCKET_TOKEN) {
    return process.env.SHIPROCKET_TOKEN;
  }

  // 2. Return cached token if valid and not forcing refresh
  const now = Date.now();
  if (!forceRefresh && cachedToken && tokenExpiresAt > now) {
    return cachedToken;
  }

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;

  if (!email || !password) {
    console.warn("⚠️ Shiprocket credentials missing in environment variables.");
    return null;
  }

  try {
    console.log("🔐 Authenticating with Shiprocket API...");
    const response = await axios.post(
      `${SHIPROCKET_API_BASE}/auth/login`,
      { email, password },
      {
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "GetYourProjectDone/1.0",
        },
        timeout: 15000,
      }
    );

    if (response.data && response.data.token) {
      cachedToken = response.data.token;
      // Shiprocket tokens last ~10 days, cache safely for 24 hours
      tokenExpiresAt = now + 24 * 60 * 60 * 1000;
      console.log("✅ Shiprocket authenticated successfully.");
      return cachedToken;
    }

    throw new Error("No token returned by Shiprocket");
  } catch (error) {
    console.error("❌ Shiprocket login error:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    return null;
  }
}

/**
 * Fetch available pickup locations from Shiprocket
 */
async function getPickupLocations() {
  const token = await getShiprocketToken();
  if (!token) return [];

  try {
    const res = await axios.get(`${SHIPROCKET_API_BASE}/settings/company/pickup`, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10000,
    });

    const addresses = res.data?.data?.shipping_address || [];
    return addresses.map((a) => ({
      id: a.id,
      pickup_location: a.pickup_location,
      city: a.city,
      state: a.state,
      pin_code: a.pin_code,
    }));
  } catch (error) {
    console.error("Failed to fetch pickup locations:", error.message);
    return [];
  }
}

/**
 * Creates an adhoc order in Shiprocket
 */
async function createShiprocketOrder({
  orderId,
  customerName,
  mobile,
  email,
  address,
  city,
  state,
  pincode,
  country = "India",
  items = [],
  totalAmount,
  paymentMethod = "prepaid",
}) {
  const token = await getShiprocketToken();
  if (!token) {
    throw new Error("Shiprocket authentication failed. Check credentials.");
  }

  // Parse customer name into first & last
  const nameParts = (customerName || "Customer").trim().split(/\s+/);
  const firstName = nameParts[0] || "Customer";
  const lastName = nameParts.slice(1).join(" ") || "";

  // Normalize phone & pincode
  const cleanPhone = String(mobile || "9999999999").replace(/\D/g, "").slice(-10) || "9999999999";
  const cleanPincode = String(pincode || "400001").replace(/\D/g, "").slice(0, 6) || "400001";

  // Determine payment method for Shiprocket
  const isPrepaid =
    paymentMethod === "op" ||
    paymentMethod === "online" ||
    paymentMethod === "prepaid" ||
    paymentMethod === "razorpay";
  const shiprocketPaymentMethod = isPrepaid ? "Prepaid" : "COD";

  // Pickup location from env or fallback to 'Home'
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION || "Home";

  // Build items list
  const formattedItems =
    items && items.length > 0
      ? items.map((item, idx) => ({
          name: String(item.title || item.name || `Item-${idx + 1}`).substring(0, 50),
          sku: String(item.projectId || item.engineeringKitId || item.id || `SKU-${orderId}-${idx + 1}`).substring(0, 50),
          units: Math.max(1, parseInt(item.quantity, 10) || 1),
          selling_price: Math.max(1, parseFloat(item.price) || 1),
        }))
      : [
          {
            name: `Project Kit - ${orderId}`,
            sku: `SKU-${orderId}`,
            units: 1,
            selling_price: Math.max(1, parseFloat(totalAmount) || 1),
          },
        ];

  const orderPayload = {
    order_id: String(orderId),
    order_date: new Date().toISOString().slice(0, 16).replace("T", " "),
    pickup_location: pickupLocation,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: (address || "Address").substring(0, 100),
    billing_city: (city || "Mumbai").substring(0, 50),
    billing_pincode: cleanPincode,
    billing_state: (state || "Maharashtra").substring(0, 50),
    billing_country: country || "India",
    billing_email: (email || "customer@example.com").substring(0, 60),
    billing_phone: cleanPhone,
    shipping_is_billing: true,
    order_items: formattedItems,
    payment_method: shiprocketPaymentMethod,
    sub_total: Math.max(1, parseFloat(totalAmount) || 1),
    length: 15,
    breadth: 15,
    height: 10,
    weight: 0.5,
  };

  console.log("📦 Creating Shiprocket Order for:", orderId);
  try {
    const response = await axios.post(
      `${SHIPROCKET_API_BASE}/orders/create/adhoc`,
      orderPayload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 25000,
      }
    );

    const data = response.data;
    console.log("✅ Shiprocket Order Created:", {
      shiprocket_order_id: data.order_id,
      shipment_id: data.shipment_id,
      status: data.status,
    });

    return {
      success: true,
      shiprocket_order_id: String(data.order_id),
      shiprocket_shipment_id: String(data.shipment_id),
      data: data,
    };
  } catch (error) {
    // If token expired, clear cache
    if (error.response?.status === 401) {
      cachedToken = null;
    }
    console.error("❌ Failed to create Shiprocket order:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    throw error;
  }
}

/**
 * Assigns courier & generates AWB for a shipment
 */
async function generateAWB(shipmentId, courierId = null) {
  if (!shipmentId) {
    throw new Error("shipmentId is required to generate AWB");
  }

  const token = await getShiprocketToken();
  if (!token) throw new Error("Shiprocket authentication failed");

  try {
    console.log(`🚚 Assigning courier/AWB for shipment: ${shipmentId}`);
    const payload = {
      shipment_id: shipmentId,
    };
    if (courierId) {
      payload.courier_id = courierId;
    }

    const response = await axios.post(
      `${SHIPROCKET_API_BASE}/courier/assign/awb`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 20000,
      }
    );

    const awbData = response.data?.response?.data || response.data;
    const awbCode = awbData?.awb_code;
    const courierName = awbData?.courier_name;

    console.log("✅ AWB Assigned:", { awbCode, courierName });

    return {
      success: true,
      awb_code: awbCode || null,
      courier_name: courierName || null,
      shipment_id: shipmentId,
      raw: response.data,
    };
  } catch (error) {
    console.error("⚠️ Courier / AWB assignment warning:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    return {
      success: false,
      awb_code: null,
      courier_name: null,
      error: error.response?.data?.message || error.message,
    };
  }
}

/**
 * Track shipment using AWB, shipmentId, or orderId
 */
async function trackShipment({ awb, shipmentId, orderId }) {
  const token = await getShiprocketToken();
  if (!token) throw new Error("Shiprocket authentication failed");

  let url = null;
  if (awb && awb !== "Not assigned") {
    url = `${SHIPROCKET_API_BASE}/courier/track/awb/${awb}`;
  } else if (shipmentId) {
    url = `${SHIPROCKET_API_BASE}/courier/track/shipment/${shipmentId}`;
  } else if (orderId) {
    url = `${SHIPROCKET_API_BASE}/orders/track/${orderId}`;
  } else {
    throw new Error("Either awb, shipmentId, or orderId is required to track");
  }

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      timeout: 15000,
    });

    const data = response.data;
    const trackingObj = data.tracking_data || data.tracking || data;

    const trackDetails = (trackingObj?.track_status === 1 && trackingObj?.shipment_track?.[0]) || trackingObj;

    return {
      success: true,
      current_status: trackDetails.current_status || trackDetails.status || "In Process",
      courier_name: trackDetails.courier_name || "Shiprocket Express",
      awb_code: trackDetails.awb_code || awb || null,
      current_location: trackDetails.current_location || trackDetails.destination || "Origin Facility",
      expected_delivery: trackDetails.expected_date || trackDetails.edd || null,
      activity: trackDetails.activities || trackDetails.checkpoints || [],
      tracking_url: trackDetails.track_url || `https://shiprocket.co//tracking/${awb || ""}`,
      raw: data,
    };
  } catch (error) {
    console.error("❌ Tracking lookup error:", error.response?.data || error.message);
    throw error;
  }
}

/**
 * Cancels a Shiprocket order
 */
async function cancelOrder(shiprocketOrderId) {
  const token = await getShiprocketToken();
  if (!token) throw new Error("Shiprocket authentication failed");

  try {
    const response = await axios.post(
      `${SHIPROCKET_API_BASE}/orders/cancel`,
      { ids: [shiprocketOrderId] },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );
    return response.data;
  } catch (error) {
    console.error("Error cancelling Shiprocket order:", error.response?.data || error.message);
    throw error;
  }
}

module.exports = {
  getShiprocketToken,
  getPickupLocations,
  createShiprocketOrder,
  generateAWB,
  trackShipment,
  cancelOrder,
};
