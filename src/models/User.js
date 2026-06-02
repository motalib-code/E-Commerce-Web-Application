const mongoose = require('mongoose');
const { dbStatus, getJsonModel } = require('../config/db');

// 1. Define Mongoose Schema
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

let MongooseUser;
try {
  MongooseUser = mongoose.model('User', UserSchema);
} catch (e) {
  MongooseUser = mongoose.model('User');
}

// 2. Build and export Unified Model Interface
const UserModel = {
  find(query) {
    return dbStatus.isMongoDB ? MongooseUser.find(query) : getJsonModel('users').find(query);
  },
  findOne(query) {
    return dbStatus.isMongoDB ? MongooseUser.findOne(query) : getJsonModel('users').findOne(query);
  },
  findById(id) {
    return dbStatus.isMongoDB ? MongooseUser.findById(id) : getJsonModel('users').findById(id);
  },
  create(data) {
    return dbStatus.isMongoDB ? MongooseUser.create(data) : getJsonModel('users').create(data);
  },
  findByIdAndUpdate(id, data, options = {}) {
    return dbStatus.isMongoDB 
      ? MongooseUser.findByIdAndUpdate(id, data, { new: true, ...options }) 
      : getJsonModel('users').findByIdAndUpdate(id, data, options);
  },
  findByIdAndDelete(id) {
    return dbStatus.isMongoDB ? MongooseUser.findByIdAndDelete(id) : getJsonModel('users').findByIdAndDelete(id);
  },
  countDocuments(query = {}) {
    return dbStatus.isMongoDB ? MongooseUser.countDocuments(query) : getJsonModel('users').countDocuments(query);
  }
};

module.exports = UserModel;
