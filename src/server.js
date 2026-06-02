require('dotenv').config();
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const { connectDB, dbStatus } = require('./config/db');

// Import Models
const User = require('./models/User');
const Product = require('./models/Product');

const app = express();

// Express Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend assets
app.use(express.static(path.join(__dirname, '../public')));

// Mount API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));

// Database statistics debug endpoint
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    database: {
      connected: dbStatus.connected,
      isMongoDB: dbStatus.isMongoDB,
      uri: dbStatus.isMongoDB ? 'MongoDB Protocol (Protected)' : dbStatus.uri
    }
  });
});

// Seed Initial System Data
const seedSystemData = async () => {
  try {
    // 1. Seed Accounts
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount === 0) {
      console.log('Seeding pre-configured Administrator account...');
      const adminSalt = await bcrypt.genSalt(10);
      const adminPassword = await bcrypt.hash('admin123', adminSalt);
      
      await User.create({
        name: 'System Administrator',
        email: 'admin@ecommerce.com',
        password: adminPassword,
        role: 'admin'
      });
      console.log('Admin account created! Log in with: admin@ecommerce.com / admin123');
    }

    const userCount = await User.countDocuments({ role: 'user' });
    if (userCount === 0) {
      console.log('Seeding pre-configured Customer account...');
      const userSalt = await bcrypt.genSalt(10);
      const userPassword = await bcrypt.hash('user123', userSalt);
      
      await User.create({
        name: 'Alex Mercer',
        email: 'user@ecommerce.com',
        password: userPassword,
        role: 'user'
      });
      console.log('Customer account created! Log in with: user@ecommerce.com / user123');
    }

    // 2. Seed Catalog Products
    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      console.log('Seeding initial premium product catalog...');
      const seedProducts = [
        {
          name: 'Quantum Nexus Smartwatch',
          description: 'A state-of-the-art smartwatch featuring a vibrant AMOLED display, biometric tracking, gesture control, and up to 14 days of dynamic battery life. Designed with a custom aerospace-grade titanium bezel.',
          price: 299.99,
          category: 'Wearables',
          stock: 15,
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60'
        },
        {
          name: 'AeroCore ANC Headphones',
          description: 'Immersive soundscapes driven by custom 40mm electro-dynamic drivers. Built-in hybrid active noise cancelling adapts to any surrounding, delivering up to 45 hours of acoustic purity.',
          price: 199.99,
          category: 'Audio',
          stock: 20,
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60'
        },
        {
          name: 'Synthetix Mechanical Keyboard',
          description: 'Hot-swappable mechanical board crafted for typing perfection. Features customized linear switches, full double-shot PBT keycaps, sound-dampening gasket mounts, and gorgeous dynamic key-backlighting.',
          price: 129.50,
          category: 'Accessories',
          stock: 12,
          imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&auto=format&fit=crop&q=60'
        },
        {
          name: 'SolarStream Portable Bank',
          description: 'High-capacity 26,800mAh power bank featuring integrated high-efficiency mono-crystalline solar panels. Delivers multiple full charges for laptops and smartphones on rugged wilderness excursions.',
          price: 59.99,
          category: 'Electronics',
          stock: 45,
          imageUrl: 'https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=500&auto=format&fit=crop&q=60'
        },
        {
          name: 'Lumina Desk Aura Lamp',
          description: 'Transform your workspaces with dynamic color gradients. Emits beautiful, eye-friendly soft hues that sync with your system audio or local weather conditions. Smart-home automation enabled.',
          price: 89.00,
          category: 'Accessories',
          stock: 25,
          imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500&auto=format&fit=crop&q=60'
        },
        {
          name: 'Titanium EDC Storage Capsule',
          description: 'An indestructible, precision-machined utility storage container. Completely waterproof, airtight, and dustproof. Perfect for keeping vital micro-electronics, currency, or emergency essentials safe.',
          price: 34.99,
          category: 'Accessories',
          stock: 50,
          imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&auto=format&fit=crop&q=60'
        }
      ];

      for (const p of seedProducts) {
        await Product.create(p);
      }
      console.log('Seeded 6 catalog products successfully.');
    }
  } catch (error) {
    console.error('Database seeding warning:', error.message);
  }
};

// Startup Sequence
const startServer = async () => {
  const PORT = process.env.PORT || 5000;

  try {
    // Connect to database
    await connectDB();
    
    // Seed system data
    await seedSystemData();

    // Start listening
    app.listen(PORT, () => {
      console.log(`===================================================`);
      console.log(` E-COMMERCE FULL-STACK SERVER RUNNING ON PORT ${PORT}`);
      console.log(` Serving application at: http://localhost:${PORT}`);
      console.log(` Database Mode: ${dbStatus.isMongoDB ? 'MongoDB Server' : 'Local-File db.json'}`);
      console.log(`===================================================`);
    });
  } catch (error) {
    console.error('Failed to initialize server application:', error.message);
    process.exit(1);
  }
};

startServer();
