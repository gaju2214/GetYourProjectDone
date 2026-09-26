const { CartItem, Project, EngineeringKit, User } = require('../models');

// Helper to compute authoritative cart data and financial totals
const getCartData = async (userId) => {
  const cartItems = await CartItem.findAll({
    where: { userId },
    include: [{ model: Project }, { model: EngineeringKit }],
    order: [['createdAt', 'ASC']],
  });

  const items = cartItems.map((item) => {
    const isKit = item.itemType === 'engineering_kit' || !!item.engineeringKitId;
    const source = isKit ? item.EngineeringKit : item.Project;
    const price = Number(source?.price) || 0;
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const itemSubtotal = price * quantity;

    return {
      id: item.id,
      cartItemId: item.id,
      userId: item.userId,
      itemType: isKit ? 'engineering_kit' : 'project',
      projectId: item.projectId,
      engineeringKitId: item.engineeringKitId,
      quantity,
      price,
      itemSubtotal,
      title: source?.title || (isKit ? 'Engineering Kit' : 'DIY Project'),
      description: source?.description || '',
      image: source?.image || '/placeholder-image.jpg',
      difficulty: source?.difficulty || 'N/A',
      category: source?.category || (isKit ? 'Engineering' : 'DIY'),
      subcategory: source?.subcategory || '',
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.itemSubtotal, 0);
  const gstRate = 0.18; // Existing GST rate: 18%
  const gst = Math.round(subtotal * gstRate);
  const deliveryCharge = subtotal > 2000 || subtotal === 0 ? 0 : 99;
  const finalTotal = subtotal + gst + deliveryCharge;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    itemCount,
    subtotal,
    gstRate,
    gst,
    deliveryCharge,
    finalTotal,
  };
};

// Add item to cart
exports.addToCart = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.body?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized: User authentication required' });
    }

    const { projectId, engineeringKitId, quantity = 1 } = req.body;
    let itemType = req.body.itemType;
    if (!itemType) {
      itemType = engineeringKitId ? 'engineering_kit' : 'project';
    }

    if (!projectId && !engineeringKitId) {
      return res.status(400).json({
        success: false,
        error: 'Missing productId or engineeringKitId in request body',
      });
    }

    const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);

    // Verify user exists in database
    const userRecord = await User.findByPk(userId);
    if (!userRecord) {
      return res.status(404).json({ success: false, error: 'User not found in database' });
    }

    // Verify product exists and fetch authoritative price
    let targetProduct = null;
    if (itemType === 'engineering_kit' || engineeringKitId) {
      itemType = 'engineering_kit';
      const kitId = engineeringKitId || projectId;
      targetProduct = await EngineeringKit.findByPk(kitId);
      if (!targetProduct) {
        return res.status(404).json({ success: false, error: 'Engineering kit not found' });
      }
    } else {
      itemType = 'project';
      targetProduct = await Project.findByPk(projectId);
      if (!targetProduct) {
        return res.status(404).json({ success: false, error: 'Project not found' });
      }
    }

    // Check if already in cart - increment quantity instead of creating duplicates
    const whereClause =
      itemType === 'engineering_kit'
        ? { userId, engineeringKitId: targetProduct.id, itemType: 'engineering_kit' }
        : { userId, projectId: targetProduct.id, itemType: 'project' };

    let cartItem = await CartItem.findOne({ where: whereClause });

    if (cartItem) {
      cartItem.quantity = (parseInt(cartItem.quantity, 10) || 0) + qtyToAdd;
      await cartItem.save();
    } else {
      cartItem = await CartItem.create({
        userId,
        itemType,
        projectId: itemType === 'project' ? targetProduct.id : null,
        engineeringKitId: itemType === 'engineering_kit' ? targetProduct.id : null,
        quantity: qtyToAdd,
      });
    }

    // Fetch synchronized updated cart
    const cartData = await getCartData(userId);

    return res.status(200).json({
      success: true,
      message: 'Item added to cart successfully',
      item: cartItem,
      ...cartData,
    });
  } catch (err) {
    console.error('Cart add error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to add item to cart',
      details: err.message,
    });
  }
};

// Get user's cart with authoritative financial calculations
exports.getCart = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.params.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized: User authentication required' });
    }

    const cartData = await getCartData(userId);

    // Provide standard response with both items array and totals
    return res.status(200).json({
      success: true,
      ...cartData,
    });
  } catch (err) {
    console.error('Cart fetch error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch cart',
      details: err.message,
    });
  }
};

// Remove item from cart
exports.removeFromCart = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const { id } = req.params;

    const cartItem = await CartItem.findByPk(id);
    if (!cartItem) {
      return res.status(404).json({ success: false, error: 'Cart item not found' });
    }

    // Verify ownership if userId is available
    if (userId && cartItem.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Not authorized to remove this item' });
    }

    const ownerId = cartItem.userId;
    await cartItem.destroy();

    const cartData = await getCartData(ownerId);

    return res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      ...cartData,
    });
  } catch (err) {
    console.error('Cart remove error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove item',
      details: err.message,
    });
  }
};

// Update quantity
exports.updateQuantity = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId;
    const { id } = req.params;
    const { quantity } = req.body;

    const newQty = parseInt(quantity, 10);
    if (!newQty || newQty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be at least 1' });
    }

    const cartItem = await CartItem.findByPk(id);
    if (!cartItem) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    if (userId && cartItem.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Not authorized to update this item' });
    }

    cartItem.quantity = newQty;
    await cartItem.save();

    const cartData = await getCartData(cartItem.userId);

    return res.status(200).json({
      success: true,
      message: 'Cart quantity updated successfully',
      item: cartItem,
      ...cartData,
    });
  } catch (err) {
    console.error('Cart update error:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to update cart item',
      details: err.message,
    });
  }
};

// Clear entire cart for authenticated user
exports.clearCart = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?.userId || req.params.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized: User authentication required' });
    }

    await CartItem.destroy({ where: { userId } });

    return res.status(200).json({
      success: true,
      message: 'Cart cleared successfully',
      items: [],
      itemCount: 0,
      subtotal: 0,
      gst: 0,
      deliveryCharge: 0,
      finalTotal: 0,
    });
  } catch (err) {
    console.error('Cart clear error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to clear cart',
      details: err.message,
    });
  }
};
