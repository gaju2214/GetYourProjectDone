const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const authenticateUser = require('../middleware/auth');

// All cart operations require authentication
router.post('/add', authenticateUser, cartController.addToCart);
router.get('/', authenticateUser, cartController.getCart);
router.get('/:userId', authenticateUser, cartController.getCart);
router.put('/update/:id', authenticateUser, cartController.updateQuantity);
router.delete('/clear', authenticateUser, cartController.clearCart);
router.delete('/clear/:userId', authenticateUser, cartController.clearCart);
router.delete('/:id', authenticateUser, cartController.removeFromCart);

module.exports = router;
