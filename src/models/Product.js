const mongoose = require('mongoose');
const { dbStatus, getJsonModel } = require('../config/db');

// 1. Define Mongoose Schema
const ProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  stock: { type: Number, required: true, default: 0 },
  imageUrl: { type: String, default: '' }
}, { timestamps: true });

let MongooseProduct;
try {
  MongooseProduct = mongoose.model('Product', ProductSchema);
} catch (e) {
  MongooseProduct = mongoose.model('Product');
}

// 2. Build and export Unified Model Interface
const ProductModel = {
  find(query = {}) {
    return dbStatus.isMongoDB ? MongooseProduct.find(query) : getJsonModel('products').find(query);
  },
  findOne(query = {}) {
    return dbStatus.isMongoDB ? MongooseProduct.findOne(query) : getJsonModel('products').findOne(query);
  },
  findById(id) {
    return dbStatus.isMongoDB ? MongooseProduct.findById(id) : getJsonModel('products').findById(id);
  },
  create(data) {
    return dbStatus.isMongoDB ? MongooseProduct.create(data) : getJsonModel('products').create(data);
  },
  findByIdAndUpdate(id, data, options = {}) {
    return dbStatus.isMongoDB 
      ? MongooseProduct.findByIdAndUpdate(id, data, { new: true, ...options }) 
      : getJsonModel('products').findByIdAndUpdate(id, data, options);
  },
  findByIdAndDelete(id) {
    return dbStatus.isMongoDB ? MongooseProduct.findByIdAndDelete(id) : getJsonModel('products').findByIdAndDelete(id);
  },
  countDocuments(query = {}) {
    return dbStatus.isMongoDB ? MongooseProduct.countDocuments(query) : getJsonModel('products').countDocuments(query);
  }
};

module.exports = ProductModel;
