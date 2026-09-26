const { Order, OrderItem, CartItem, Project, EngineeringKit, UserInfo, User } = require("../models");
const generateOrderId = require("../utils/generateOrderId");
const axios = require("axios");
const { Op } = require("sequelize");

exports.addOrder = async (req, res) => {
  try {
    const {
      user_id,
      mobile,
      customerName,
      productId,
      shippingAddress,
      address,
      city,
      pincode,
      state,
      country,
      paymentMethod,
      totalAmount,
      status,
      paymentStatus,
      quantity,
    } = req.body;

    const orderId = generateOrderId();
    const newOrder = await Order.create({
      orderId,
      user_id,
      mobile,
      customerName,
      productId,
      shippingAddress,
      address,
      city,
      pincode,
      state,
      country,
      paymentMethod,
      totalAmount,
      status,
      paymentStatus,
      quantity,
    });

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: newOrder,
      orderId: orderId,
    });
  } catch (error) {
    console.error("Error adding order:", error);
    res.status(500).json({ success: false, error: "Failed to add order" });
  }
};

exports.placeOrder = async (req, res) => {
  const userId = req.user?.id || req.user?.userId || req.body.user_id;
  if (!userId) {
    return res.status(401).json({ success: false, error: "Unauthorized: User must be logged in" });
  }

  try {
    const cartItems = await CartItem.findAll({
      where: { userId },
      include: [{ model: Project }, { model: EngineeringKit }],
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ success: false, error: "Cart is empty" });
    }

    const validatedItems = [];
    let authoritativeSubtotal = 0;

    for (const item of cartItems) {
      const isKit = item.itemType === 'engineering_kit' || !!item.engineeringKitId;
      const source = isKit ? item.EngineeringKit : item.Project;
      const price = Number(source?.price) || 0;
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const itemSubtotal = price * quantity;

      authoritativeSubtotal += itemSubtotal;
      validatedItems.push({
        itemType: isKit ? 'engineering_kit' : 'project',
        projectId: isKit ? null : item.projectId,
        engineeringKitId: isKit ? item.engineeringKitId : null,
        quantity,
        price,
        title: source?.title || 'Product Item',
      });
    }

    const gstRate = 0.18;
    const gst = Math.round(authoritativeSubtotal * gstRate);
    const deliveryCharge = authoritativeSubtotal > 2000 ? 0 : 99;
    const totalAmount = authoritativeSubtotal + gst + deliveryCharge;

    const orderId = generateOrderId();

    const order = await Order.create({
      user_id: userId,
      totalAmount,
      orderId,
      status: "pending",
      paymentStatus: "initiated",
      paymentMethod: req.body.paymentMethod || "cod",
      mobile: req.body.mobile || "0000000000",
      customerName: req.body.customerName || "Customer",
      shippingAddress: req.body.shippingAddress || "Default Shipping Address",
      address: req.body.address || "",
      city: req.body.city || "",
      pincode: req.body.pincode || "",
      state: req.body.state || "",
      country: req.body.country || "India",
      quantity: validatedItems.reduce((sum, i) => sum + i.quantity, 0).toString(),
    });

    for (const item of validatedItems) {
      await OrderItem.create({
        orderId: order.orderId,
        itemType: item.itemType,
        projectId: item.projectId,
        engineeringKitId: item.engineeringKitId,
        quantity: item.quantity,
        price: item.price,
      });
    }

    // Clear cart after placing cart order
    await CartItem.destroy({ where: { userId } });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      orderId: order.orderId,
      order,
      subtotal: authoritativeSubtotal,
      gst,
      deliveryCharge,
      totalAmount,
    });
  } catch (err) {
    console.error('placeOrder error:', err);
    res.status(500).json({ success: false, error: "Order failed", details: err.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.body.user_id;
    if (!userId) {
      return res.status(401).json({ success: false, error: "Unauthorized: User must be logged in" });
    }

    const {
      mobile,
      customerName,
      productId,
      shippingAddress,
      address,
      city,
      pincode,
      state,
      country,
      paymentMethod,
      quantity,
    } = req.body;

    const orderId = generateOrderId();

    const newOrder = await Order.create({
      orderId,
      user_id: userId,
      mobile: mobile || "0000000000",
      customerName: customerName || "Customer",
      productId,
      shippingAddress: shippingAddress || address || "Default Address",
      address,
      city,
      pincode,
      state,
      country,
      paymentMethod: paymentMethod || "cod",
      totalAmount: req.body.totalAmount || 0,
      status: "pending",
      quantity: quantity || 1,
      paymentStatus: paymentMethod === "cod" ? "pending" : "initiated",
    });

    res.status(201).json({ 
      success: true, 
      order: newOrder, 
      orderId: orderId 
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ success: false, error: "Failed to create order" });
  }
};

exports.createOrderWithShipping = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.body.user_id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized: Please log in to complete your order."
      });
    }

    const {
      mobile,
      customerName,
      shippingAddress,
      address,
      city,
      pincode,
      state,
      country = "India",
      paymentMethod = "cod",
      cartItems,
      productId,
      engineeringKitId,
      itemType,
      quantity,
      profile,
      isBuyNow = false,
    } = req.body;

    // Validate customer contact
    if (!mobile || !customerName) {
      return res.status(400).json({
        success: false,
        error: "Customer name and mobile number are required."
      });
    }

    // Determine items to purchase
    let itemsToProcess = [];
    if (cartItems && Array.isArray(cartItems) && cartItems.length > 0) {
      itemsToProcess = cartItems;
    } else if (productId || engineeringKitId) {
      itemsToProcess = [{
        productId: productId || engineeringKitId,
        engineeringKitId: engineeringKitId || (itemType === 'engineering_kit' ? productId : null),
        projectId: itemType !== 'engineering_kit' && !engineeringKitId ? productId : null,
        itemType: itemType || (engineeringKitId ? 'engineering_kit' : 'project'),
        quantity: quantity || 1,
      }];
    }

    if (itemsToProcess.length === 0) {
      return res.status(400).json({
        success: false,
        error: "No products specified for this order."
      });
    }

    // Authoritative Database Price & Product Verification
    const validatedItems = [];
    let authoritativeSubtotal = 0;

    for (const item of itemsToProcess) {
      const isKit = item.itemType === 'engineering_kit' || !!item.engineeringKitId;
      const targetId = isKit
        ? (item.engineeringKitId || item.productId || item.id)
        : (item.projectId || item.productId || item.id);

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);

      let productRecord = null;
      if (isKit) {
        productRecord = await EngineeringKit.findByPk(targetId);
      } else {
        productRecord = await Project.findByPk(targetId);
      }

      if (!productRecord) {
        return res.status(404).json({
          success: false,
          error: `Product ID ${targetId} (${isKit ? 'Engineering Kit' : 'DIY Project'}) was not found in the database.`,
        });
      }

      const authoritativeUnitPrice = Number(productRecord.price) || 0;
      const lineSubtotal = authoritativeUnitPrice * qty;
      authoritativeSubtotal += lineSubtotal;

      validatedItems.push({
        itemType: isKit ? 'engineering_kit' : 'project',
        projectId: isKit ? null : productRecord.id,
        engineeringKitId: isKit ? productRecord.id : null,
        quantity: qty,
        price: authoritativeUnitPrice,
        title: productRecord.title || (isKit ? 'Engineering Kit' : 'DIY Project'),
        image: productRecord.image || null,
        lineSubtotal,
      });
    }

    // Authoritative Financial Calculations
    const gstRate = 0.18; // 18% GST standard
    const authoritativeGst = Math.round(authoritativeSubtotal * gstRate);
    const authoritativeDelivery = authoritativeSubtotal > 2000 ? 0 : 99;
    const authoritativeFinalTotal = authoritativeSubtotal + authoritativeGst + authoritativeDelivery;
    const totalQuantity = validatedItems.reduce((sum, i) => sum + i.quantity, 0);

    // Address resolution
    let finalAddress = address || shippingAddress || profile?.address || null;
    let finalCity = city || profile?.city || null;
    let finalPincode = pincode || profile?.pincode || null;
    let finalState = state || profile?.state || null;
    let finalCountry = country || profile?.country || "India";

    if (!finalAddress || !finalCity) {
      try {
        const userRecord = await User.findByPk(userId);
        if (userRecord) {
          finalAddress = finalAddress || userRecord.address || null;
          finalCity = finalCity || userRecord.city || null;
          finalPincode = finalPincode || userRecord.pincode || null;
          finalState = finalState || userRecord.state || null;
        }
      } catch (e) {
        console.warn('Could not fetch user record for address fallback', e.message);
      }
    }

    const orderId = generateOrderId();

    // Create Order in Database
    const newOrder = await Order.create({
      orderId,
      user_id: userId,
      mobile,
      customerName,
      productId: validatedItems[0]?.projectId ? String(validatedItems[0].projectId) : (validatedItems[0]?.engineeringKitId ? String(validatedItems[0].engineeringKitId) : null),
      shippingAddress: finalAddress || "Standard Delivery",
      address: finalAddress,
      city: finalCity,
      pincode: finalPincode,
      state: finalState,
      country: finalCountry,
      paymentMethod,
      totalAmount: authoritativeFinalTotal,
      status: "pending",
      quantity: totalQuantity.toString(),
      paymentStatus: paymentMethod === "cod" ? "pending" : "initiated",
      shiprocket_order_id: null,
    });

    // Create OrderItems in Database
    for (const item of validatedItems) {
      await OrderItem.create({
        orderId: newOrder.orderId,
        itemType: item.itemType,
        projectId: item.projectId,
        engineeringKitId: item.engineeringKitId,
        quantity: item.quantity,
        price: item.price,
      });
    }

    // If this was a Cart Checkout (not Buy Now), clear the user's cart in DB
    if (!isBuyNow) {
      await CartItem.destroy({ where: { userId } });
      console.log(`🧹 Cleared cart for user ${userId} after successful cart checkout.`);
    }

    // Shiprocket Integration (Graceful)
    let shiprocketData = null;
    try {
      const shiprocketController = require('./shiprocketController');

      const shiprocketReqData = {
        body: {
          order_id: orderId,
          profile: profile || {
            name: customerName,
            lastname: "",
            address: finalAddress || "Default Address",
            city: finalCity || "Mumbai",
            pincode: finalPincode || "400001",
            state: finalState || "Maharashtra",
            country: finalCountry || "India",
            email: req.user?.email || "customer@example.com",
            phoneNumber: mobile,
          },
          cartItems: validatedItems.map((v) => ({
            title: v.title,
            projectId: v.projectId || v.engineeringKitId || `PROD-${orderId}`,
            quantity: v.quantity,
            price: v.price,
          })),
          paymentMethod,
          total: authoritativeFinalTotal,
        },
      };

      const mockRes = {
        json: (data) => { shiprocketData = data; },
        status: () => mockRes,
      };

      await shiprocketController.createShiprocketOrder(shiprocketReqData, mockRes);

      if (shiprocketData && shiprocketData.success) {
        await newOrder.update({
          status: "confirmed",
          shiprocket_order_id: shiprocketData.shiprocket_order_id || shiprocketData.order_id,
        });

        return res.status(201).json({
          success: true,
          message: "Order placed and shipping created successfully",
          order: newOrder,
          orderId,
          subtotal: authoritativeSubtotal,
          gst: authoritativeGst,
          deliveryCharge: authoritativeDelivery,
          totalAmount: authoritativeFinalTotal,
          shiprocketOrderId: shiprocketData.shiprocket_order_id || shiprocketData.order_id,
        });
      }
    } catch (shiprocketError) {
      console.warn("⚠️ Shiprocket notification info:", shiprocketError.message);
      // Order in DB was created successfully
    }

    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: newOrder,
      orderId,
      subtotal: authoritativeSubtotal,
      gst: authoritativeGst,
      deliveryCharge: authoritativeDelivery,
      totalAmount: authoritativeFinalTotal,
    });
  } catch (error) {
    console.error("❌ Error creating order with shipping:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to place order",
      details: error.message,
    });
  }
};



  
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [
        {
          model: OrderItem,
          as: "OrderItems",
          include: [
            {
              model: Project,
              as: "Project",
              attributes: ["id", "title", "price", "image"]
            },
            {
              model: EngineeringKit,
              as: "EngineeringKit",
              attributes: ["id", "title", "price", "image"]
            }
          ]
        }
        ,
        {
          model: User,
          as: 'User',
          attributes: ['id', 'name', 'email']
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    // ✅ Return with both formats for compatibility
    const formattedOrders = orders.map(order => ({
      ...order.toJSON(), // Includes OrderItems
      // Keep order_items for backward compatibility
      order_items: order.OrderItems?.map(item => ({
        name: item.Project?.title || "N/A",
        sku: item.projectId,
        units: item.quantity,
        selling_price: item.Project?.price || 0,
        // Also keep the full item data
        Project: item.Project
      })) || []
    }));

    res.json({
      success: true,
      data: formattedOrders
    });
  } catch (error) {
    console.error("Error fetching all orders:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch orders"
    });
  }
};


exports.getOrdersByUser = async (req, res) => {
  const { user_id } = req.params;
  
  try {
    console.log('Step 1: Testing simple Order query...');
    const simpleOrders = await Order.findAll({ 
      where: { user_id },
      raw: true 
    });
    console.log('Simple orders result:', simpleOrders);

    if (simpleOrders.length === 0) {
      return res.json({ message: 'No orders found for this user', orders: [] });
    }

    console.log('Step 2: Testing with OrderItems...');
    const ordersWithItems = await Order.findAll({
      where: { user_id },
      include: [{
        model: OrderItem,
        as: 'OrderItems' // ✅ Use the alias from your association
      }]
    });
    console.log('Orders with items:', ordersWithItems.length);

    console.log('Step 3: Testing full query...');
    const fullOrders = await Order.findAll({
      where: { user_id },
      include: [
        {
          model: OrderItem,
          as: 'OrderItems', // ✅ Use the alias from your association
          include: [
            {
              model: Project,
              as: 'Project' // ✅ Use the alias from OrderItem association
            },
            {
              model: EngineeringKit,
              as: 'EngineeringKit'
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    console.log('Full orders result:', fullOrders.length);
    res.json(fullOrders);
    
  } catch (err) {
    console.error('Error at step:', err.message);
    console.error('Full error:', err);
    res.status(500).json({ 
      error: err.message,
      details: err.stack
    });
  }
};

// ✅ Fetch detailed order with items, calculation & invoice metadata
exports.getOrderByOrderId = async (req, res) => {
  const { orderId } = req.params;
  try {
    const order = await Order.findOne({
      where: {
        [Op.or]: [
          { orderId },
          ...(isNaN(orderId) ? [] : [{ id: Number(orderId) }])
        ]
      },
      include: [
        {
          model: OrderItem,
          as: 'OrderItems',
          include: [
            { model: Project, as: 'Project' },
            { model: EngineeringKit, as: 'EngineeringKit' }
          ]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const subtotal = order.OrderItems && order.OrderItems.length > 0
      ? order.OrderItems.reduce((acc, item) => acc + (Number(item.price) * Number(item.quantity)), 0)
      : (order.totalAmount ? Math.round(order.totalAmount / 1.18) : 0);
    const gst = Math.round(subtotal * 0.18);
    const delivery = subtotal > 2000 ? 0 : 99;

    res.json({
      success: true,
      order,
      invoice: {
        invoiceNumber: `INV-${order.orderId}`,
        invoiceDate: order.createdAt,
        gstin: "27AABCU9603R1ZM",
        pan: "AABCU9603R",
        companyName: "Get Your Project Done (Engipro Technologies Pvt. Ltd.)",
        companyAddress: "Innovation & Robotics Hub, Shivaji Nagar, Pune, Maharashtra - 411005",
        companyEmail: "support@getyourprojectdone.in",
        companyPhone: "+91 96994 56731",
        supportWhatsApp: "+91 70300 23573",
        subtotal,
        gst,
        cgst: Math.round(gst / 2),
        sgst: Math.round(gst / 2),
        deliveryCharge: delivery,
        finalTotal: order.totalAmount || (subtotal + gst + delivery),
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus || 'paid',
        customer: {
          name: order.customerName,
          mobile: order.mobile,
          address: order.address || order.shippingAddress,
          city: order.city,
          state: order.state,
          pincode: order.pincode,
          country: order.country || "India"
        }
      }
    });
  } catch (err) {
    console.error('Error fetching order by orderId:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

// ✅ Live Product / Order Tracking API
exports.trackOrder = async (req, res) => {
  const { orderId } = req.params;
  try {
    const order = await Order.findOne({
      where: {
        [Op.or]: [
          { orderId },
          ...(isNaN(orderId) ? [] : [{ id: Number(orderId) }])
        ]
      },
      include: [
        {
          model: OrderItem,
          as: 'OrderItems',
          include: [
            { model: Project, as: 'Project' },
            { model: EngineeringKit, as: 'EngineeringKit' }
          ]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ success: false, message: 'No shipment found with this Order ID' });
    }

    const orderDate = new Date(order.createdAt);
    const estDelivery = new Date(orderDate.getTime() + 4 * 24 * 60 * 60 * 1000);
    const statusNormalized = (order.status || 'pending').toLowerCase();

    const milestones = [
      {
        step: 1,
        title: "Order Placed & Verified",
        description: "Order confirmed and entered into fulfillment queue",
        time: orderDate.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        completed: true,
        current: statusNormalized === "pending" || statusNormalized === "confirmed",
      },
      {
        step: 2,
        title: "Quality Tested & Packed",
        description: "Hardware microcontrollers, sensors & components tested at Pune Testing Hub",
        time: ["processing", "shipped", "out_for_delivery", "delivered"].includes(statusNormalized) 
          ? new Date(orderDate.getTime() + 12 * 3600 * 1000).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) 
          : "Expected within 12-24 hours",
        completed: ["processing", "shipped", "out_for_delivery", "delivered"].includes(statusNormalized),
        current: statusNormalized === "processing",
      },
      {
        step: 3,
        title: "Dispatched with Courier",
        description: "Handed over to Express Courier Partner (Shiprocket Express / BlueDart)",
        time: ["shipped", "out_for_delivery", "delivered"].includes(statusNormalized)
          ? new Date(orderDate.getTime() + 28 * 3600 * 1000).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
          : "Scheduled for next courier pickup",
        completed: ["shipped", "out_for_delivery", "delivered"].includes(statusNormalized),
        current: statusNormalized === "shipped",
      },
      {
        step: 4,
        title: "Out for Delivery",
        description: `Shipment arrived at ${order.city || 'destination'} sorting hub. Delivery executive assigned.`,
        time: ["out_for_delivery", "delivered"].includes(statusNormalized)
          ? new Date(orderDate.getTime() + 72 * 3600 * 1000).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
          : "Expected soon",
        completed: ["out_for_delivery", "delivered"].includes(statusNormalized),
        current: statusNormalized === "out_for_delivery",
      },
      {
        step: 5,
        title: "Delivered",
        description: `Package securely delivered to ${order.customerName}`,
        time: statusNormalized === "delivered" 
          ? new Date(orderDate.getTime() + 96 * 3600 * 1000).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
          : estDelivery.toLocaleDateString("en-IN", { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
        completed: statusNormalized === "delivered",
        current: false,
      }
    ];

    res.json({
      success: true,
      orderId: order.orderId,
      status: order.status,
      courierPartner: "Shiprocket Express (BlueDart / Delhivery Surface)",
      awbNumber: order.shiprocket_order_id ? `SR${order.shiprocket_order_id}` : `AWB${order.orderId.replace(/\D/g, '').slice(-8)}IN`,
      estimatedDelivery: estDelivery.toLocaleDateString("en-IN", { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
      origin: "Engipro Logistics Hub, Pune, Maharashtra - 411005",
      destination: `${order.city || 'Destination City'}, ${order.state || 'India'} - ${order.pincode || ''}`,
      recipientName: order.customerName,
      recipientPhone: order.mobile,
      milestones,
      items: (order.OrderItems || []).map(oi => ({
        id: oi.id,
        title: oi.Project?.title || oi.EngineeringKit?.title || `Item #${oi.id}`,
        quantity: oi.quantity,
        price: oi.price,
        image: oi.Project?.image || oi.EngineeringKit?.image || null
      })),
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus
    });
  } catch (err) {
    console.error('Error tracking order:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};
exports.updateShiprocketOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    // Update in your DB
    const updatedOrder = await Order.update(
      { status },
      { where: { orderId } }
    );

    if (updatedOrder[0] === 0) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, message: "Order updated successfully", orderId, status });
  } catch (error) {
    console.error("Error updating Shiprocket order:", error);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;

    const order = await Order.findByPk(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: "Order not found"
      });
    }

    await order.update({
      status: status || order.status,
      paymentStatus: paymentStatus || order.paymentStatus
    });

    res.status(200).json({
      success: true,
      message: "Order updated successfully",
      order
    });
  } catch (error) {
    console.error("Error updating order:", error);
    res.status(500).json({
      success: false,
      error: "Failed to update order"
    });
  }
};

// ✅ Cancel Order with Reason
exports.cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Cancellation reason is required"
      });
    }

    const order = await Order.findByPk(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Only allow cancellation if order is pending or confirmed
    if (!['pending', 'confirmed'].includes(order.status?.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.status}`
      });
    }

    // Determine who initiated cancellation (authenticated user if present)
    const cancelledBy = req.user?.id || order.user_id || null;

    // Update order status to cancelled
    await order.update({
      status: 'cancelled',
      cancellationReason: reason,
      cancelledAt: new Date(),
      cancelledBy
    });

    res.json({
      success: true,
      message: "Order cancellation request submitted successfully",
      data: order
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({
      success: false,
      error: "Failed to cancel order"
    });
  }
};
