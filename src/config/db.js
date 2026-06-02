const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Global database connection status
const dbStatus = {
  connected: false,
  isMongoDB: false,
  uri: '',
  fallbackPath: path.join(__dirname, '../../data/db.json')
};

// File-based JSON Database implementation for offline zero-config fallback
class JSONDbManager {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { users: [], products: [], orders: [] };
    this.init();
  }

  init() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(this.filePath)) {
        const content = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(content);
        // Ensure standard structure
        if (!this.data.users) this.data.users = [];
        if (!this.data.products) this.data.products = [];
        if (!this.data.orders) this.data.orders = [];
      } else {
        this.save();
      }
    } catch (error) {
      console.error('Failed to initialize JSON database file:', error.message);
    }
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (error) {
      console.error('Failed to save to JSON database:', error.message);
    }
  }

  // Generic helper methods
  generateId() {
    return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
  }

  createModel(collectionName) {
    const manager = this;
    return {
      name: collectionName,
      async find(query = {}) {
        let results = [...manager.data[collectionName]];
        // Simple query matching
        for (const key in query) {
          if (query[key] !== undefined) {
            results = results.filter(item => {
              if (item[key] === query[key]) return true;
              // Support array matching or nested fields if needed
              if (Array.isArray(item[key]) && item[key].includes(query[key])) return true;
              return false;
            });
          }
        }
        return results;
      },

      async findOne(query = {}) {
        const results = await this.find(query);
        return results[0] || null;
      },

      async findById(id) {
        const item = manager.data[collectionName].find(item => item._id === id || item.id === id);
        return item || null;
      },

      async create(docData) {
        const newDoc = {
          _id: manager.generateId(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...docData
        };
        manager.data[collectionName].push(newDoc);
        manager.save();
        return newDoc;
      },

      async findByIdAndUpdate(id, updateData, options = {}) {
        const index = manager.data[collectionName].findIndex(item => item._id === id || item.id === id);
        if (index === -1) return null;
        
        manager.data[collectionName][index] = {
          ...manager.data[collectionName][index],
          ...updateData,
          updatedAt: new Date().toISOString()
        };
        manager.save();
        return manager.data[collectionName][index];
      },

      async findByIdAndDelete(id) {
        const index = manager.data[collectionName].findIndex(item => item._id === id || item.id === id);
        if (index === -1) return null;
        const deleted = manager.data[collectionName].splice(index, 1)[0];
        manager.save();
        return deleted;
      },

      async countDocuments(query = {}) {
        const results = await this.find(query);
        return results.length;
      }
    };
  }
}

// Instance of JSON Database
let jsonDbInstance = null;
const getJsonModel = (modelName) => {
  if (!jsonDbInstance) {
    jsonDbInstance = new JSONDbManager(dbStatus.fallbackPath);
  }
  return jsonDbInstance.createModel(modelName);
};

// Main Connection Routine
const connectDB = async () => {
  let connectionUri = process.env.MONGODB_URI;

  if (connectionUri) {
    try {
      console.log('Attempting standard MongoDB connection to configured URI...');
      await mongoose.connect(connectionUri, {
        serverSelectionTimeoutMS: 5000
      });
      dbStatus.connected = true;
      dbStatus.isMongoDB = true;
      dbStatus.uri = connectionUri;
      console.log('Successfully connected to external MongoDB database.');
      return;
    } catch (err) {
      console.warn(`Standard MongoDB connection failed: ${err.message}`);
      console.log('Retrying with local in-memory fallback...');
    }
  }

  // Fallback 1: Try in-memory MongoDB Server (ideal for localized offline dev)
  try {
    console.log('Attempting to launch internal in-memory MongoDB Server...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongoServer = await MongoMemoryServer.create();
    const inMemoryUri = mongoServer.getUri();
    
    await mongoose.connect(inMemoryUri);
    dbStatus.connected = true;
    dbStatus.isMongoDB = true;
    dbStatus.uri = inMemoryUri;
    console.log('Successfully launched and connected to in-memory MongoDB.');
    return;
  } catch (err) {
    console.warn(`Could not boot in-memory MongoDB Server: ${err.message}`);
    console.log('Activating resilient JSON file database fallback...');
  }

  // Fallback 2: Activate local file database
  dbStatus.connected = true;
  dbStatus.isMongoDB = false;
  dbStatus.uri = dbStatus.fallbackPath;
  console.log(`Database activated in Local-File mode. Data located at: ${dbStatus.fallbackPath}`);
};

module.exports = {
  connectDB,
  dbStatus,
  getJsonModel
};
