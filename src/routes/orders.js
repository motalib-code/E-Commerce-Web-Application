const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');

// @route   POST /api/orders
// @desc    Place a new shopping order (Checkout)
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Shopping cart is empty. Cannot place order' });
    }

    if (
      !shippingAddress ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.zipCode ||
      !shippingAddress.country
    ) {
      return res.status(400).json({ success: false, message: 'Please provide complete shipping address details' });
    }

    const processedItems = [];
    let calculatedTotal = 0;

    // Validate product stock and calculate correct pricing
    for (const cartItem of items) {
      const product = await Product.findById(cartItem.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product '${cartItem.name}' (ID: ${cartItem.productId}) no longer exists in our catalog`
        });
      }

      // Check stock availability
      if (product.stock < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product '${product.name}'. Remaining available: ${product.stock}`
        });
      }

      // Decrement product warehouse stock
      const newStock = product.stock - cartItem.quantity;
      await Product.findByIdAndUpdate(product._id, { stock: newStock });

      processedItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: cartItem.quantity
      });

      calculatedTotal += product.price * cartItem.quantity;
    }

    // Write order records
    const order = await Order.create({
      userId: req.user._id || req.user.id,
      userName: req.user.name,
      items: processedItems,
      totalAmount: parseFloat(calculatedTotal.toFixed(2)),
      shippingAddress,
      status: 'Pending'
    });

    return res.status(201).json({
      success: true,
      message: 'Order checked out and placed successfully',
      order
    });
  } catch (error) {
    console.error('Checkout error:', error.message);
    return res.status(500).json({ success: false, message: 'Server failed to process order checkout' });
  }
});

// @route   GET /api/orders/my-orders
// @desc    Retrieve logged-in user's personal order history
// @access  Private
router.get('/my-orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id || req.user.id });
    // Sort manually or rely on creation dates
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error('Fetch customer orders error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error retrieving order history' });
  }
});

// @route   GET /api/orders
// @desc    Retrieve all customer orders (Admin ledger)
// @access  Private/Admin
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const orders = await Order.find({});
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    console.error('Fetch master order list error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error retrieving all orders' });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update delivery progress status of an order
// @access  Private/Admin
router.put('/:id/status', protect, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Choose from: ${allowedStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const updatedOrder = await Order.findByIdAndUpdate(req.params.id, { status });

    return res.status(200).json({
      success: true,
      message: `Order status updated to '${status}'`,
      order: updatedOrder
    });
  } catch (error) {
    console.error('Update order status error:', error.message);
    return res.status(500).json({ success: false, message: 'Server failed to update order status' });
  }
});

module.exports = router;
