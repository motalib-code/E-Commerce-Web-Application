const mongoose = require('mongoose');
const { dbStatus, getJsonModel } = require('../config/db');

// 1. Define Mongoose Schema
const OrderSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  items: [{
    productId: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true }
  }],
  totalAmount: { type: Number, required: true },
  shippingAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
    default: 'Pending'
  }
}, { timestamps: true });

let MongooseOrder;
try {
  MongooseOrder = mongoose.model('Order', OrderSchema);
} catch (e) {
  MongooseOrder = mongoose.model('Order');
}

// 2. Build and export Unified Model Interface
const OrderModel = {
  find(query = {}) {
    return dbStatus.isMongoDB ? MongooseOrder.find(query) : getJsonModel('orders').find(query);
  },
  findOne(query = {}) {
    return dbStatus.isMongoDB ? MongooseOrder.findOne(query) : getJsonModel('orders').findOne(query);
  },
  findById(id) {
    return dbStatus.isMongoDB ? MongooseOrder.findById(id) : getJsonModel('orders').findById(id);
  },
  create(data) {
    return dbStatus.isMongoDB ? MongooseOrder.create(data) : getJsonModel('orders').create(data);
  },
  findByIdAndUpdate(id, data, options = {}) {
    return dbStatus.isMongoDB 
      ? MongooseOrder.findByIdAndUpdate(id, data, { new: true, ...options }) 
      : getJsonModel('orders').findByIdAndUpdate(id, data, options);
  },
  findByIdAndDelete(id) {
    return dbStatus.isMongoDB ? MongooseOrder.findByIdAndDelete(id) : getJsonModel('orders').findByIdAndDelete(id);
  },
  countDocuments(query = {}) {
    return dbStatus.isMongoDB ? MongooseOrder.countDocuments(query) : getJsonModel('orders').countDocuments(query);
  }
};

module.exports = OrderModel;
