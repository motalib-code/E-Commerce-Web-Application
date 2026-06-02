const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect, authorize } = require('../middleware/auth');

// @route   GET /api/products
// @desc    Retrieve all products in database
// @access  Public
router.get('/', async (req, res) => {
  try {
    const products = await Product.find({});
    return res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    console.error('Fetch products error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error retrieving product catalog' });
  }
});

// @route   GET /api/products/:id
// @desc    Retrieve details for a single product
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.id || req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    return res.status(200).json({ success: true, product });
  } catch (error) {
    console.error('Fetch product detail error:', error.message);
    return res.status(500).json({ success: false, message: 'Server error retrieving product detail' });
  }
});

// @route   POST /api/products
// @desc    Create a new catalog product
// @access  Private/Admin
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body;

    if (!name || !description || price === undefined || !category || stock === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide name, description, price, category, and stock' });
    }

    const product = await Product.create({
      name,
      description,
      price: Number(price),
      category,
      stock: Number(stock),
      imageUrl: imageUrl || ''
    });

    return res.status(201).json({ success: true, message: 'Product created successfully', product });
  } catch (error) {
    console.error('Create product error:', error.message);
    return res.status(500).json({ success: false, message: 'Server failed to create product' });
  }
});

// @route   PUT /api/products/:id
// @desc    Modify an existing catalog product
// @access  Private/Admin
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { name, description, price, category, stock, imageUrl } = req.body;
    
    let product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const updatedData = {};
    if (name !== undefined) updatedData.name = name;
    if (description !== undefined) updatedData.description = description;
    if (price !== undefined) updatedData.price = Number(price);
    if (category !== undefined) updatedData.category = category;
    if (stock !== undefined) updatedData.stock = Number(stock);
    if (imageUrl !== undefined) updatedData.imageUrl = imageUrl;

    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, updatedData);

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: updatedProduct
    });
  } catch (error) {
    console.error('Update product error:', error.message);
    return res.status(500).json({ success: false, message: 'Server failed to update product' });
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete a product from inventory
// @access  Private/Admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await Product.findByIdAndDelete(req.params.id);

    return res.status(200).json({ success: true, message: 'Product deleted from inventory' });
  } catch (error) {
    console.error('Delete product error:', error.message);
    return res.status(500).json({ success: false, message: 'Server failed to delete product' });
  }
});

module.exports = router;
