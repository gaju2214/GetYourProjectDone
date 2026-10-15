module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define("Orders", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true, // ✅ Changed to true for Shiprocket orders (guest checkout)
      references: {
        model: 'users',
        key: 'id'
      }
    },
    mobile: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    customerName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    productId: {
      type: DataTypes.STRING,
      allowNull: true, // For backward compatibility
    },
    shippingAddress: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    // Separate address fields so dashboard can show full address
    address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    pincode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    paymentMethod: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    totalAmount: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING,
      defaultValue: "pending",
    },
    paymentStatus: {
      type: DataTypes.STRING,
      defaultValue: "initiated",
    },
    quantity: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // ✅ Razorpay integration fields
    razorpay_order_id: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    razorpay_payment_id: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true, // Prevents duplicate order creation for the same payment ID
    },
    razorpay_signature: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // ✅ Shiprocket Shipping API order & AWB fields
    shiprocket_order_id: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    shiprocket_shipment_id: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    shiprocket_awb: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    courier_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    tracking_url: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // ✅ NEW: Shiprocket Checkout order ID
    shiprocket_checkout_order_id: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true, // Prevent duplicate orders from webhook
    },
    // ✅ NEW: Track order source
    order_source: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "manual", // "manual", "shiprocket_checkout"
    },
    // ✅ NEW: Cancellation fields
    cancellationReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  });

  Order.associate = (models) => {
    Order.hasMany(models.OrderItem, {
      foreignKey: "orderId",
      sourceKey: "orderId",
      as: "OrderItems",
    });

    Order.belongsTo(models.User, {
      foreignKey: "user_id",
      targetKey: "id"
    });
  };

  return Order;
};
