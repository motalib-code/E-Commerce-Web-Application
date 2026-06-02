# Nexus Premium E-Commerce Store

Welcome to **Nexus**, a stunning, full-stack single-page E-Commerce application. It features a complete product catalog, reactive shopping cart, secure checkout, live order tracking with a visual progress stepper, and a tabbed Administrator Panel for inventory CRUD and order status logistics.

The application is built on a highly resilient architecture that operates with **zero database configuration** out of the box, falling back to a self-contained local JSON database if external MongoDB services are unavailable.

---

## ⚡ Key Features

- **Full-Stack REST Architecture**: Complete set of backend API controllers for authentication, products, and checkout orders.
- **Resilient Database Layer**: Tries to connect to your custom MongoDB server. If empty or unreachable, it boots a local memory MongoDB; if blocked, it switches seamlessly to a local `db.json` file adapter keeping identical API behavior.
- **Role-Based Access Control (RBAC)**: Secure routes restricted to `admin` or standard `user` clients.
- **Visual Shipment Stepper Tracker**: Watch order status transitions in real time with an animated progress line stepper (`Pending` ➔ `Processing` ➔ `Shipped` ➔ `Delivered`).
- **Complete Inventory Administration**: Full CRUD dashboard for adding new products, modifying existing ones (with real-time catalog sync), deleting sold out lines, and fulfilling customer orders.
- **High-Fidelity UI Design**: Curated, responsive dark slate theme built with custom glassmorphism panels, the Outfit Google font-face, floating box shadows, and smooth micro-animations.

---

## 📁 Repository Structure

```
E-Commerce Web Application/
├── public/
│   ├── index.html        # Semantic HTML layout
│   ├── app.js            # Frontend Routing, State, & API controllers
│   └── styles.css        # Premium custom CSS styling
├── src/
│   ├── server.js         # Backend Express startup & seeding entry point
│   ├── config/
│   │   └── db.js         # Connection orchestrator & JSON DB adapter fallback
│   ├── middleware/
│   │   └── auth.js       # Security JWT protection & RBAC middleware
│   ├── models/
│   │   ├── User.js       # User schema wrapper (MongoDB/JSON DB)
│   │   ├── Product.js    # Product schema wrapper
│   │   └── Order.js      # Order schema wrapper
│   └── routes/
│       ├── auth.js       # Authentication routers (/register, /login, /profile)
│       ├── products.js   # Catalog items routers (Public/Admin REST CRUD)
│       └── orders.js     # Checkout orders routers (Customer checkout / Admin fulfill)
├── .env                  # Port, JWT key, and optional MongoDB URI bindings
├── package.json          # Node dependencies list
└── README.md             # This comprehensive guidebook
```

---

## 🚀 Getting Started

### 1. Verify Node.js
Ensure you have **Node.js** (v18+) installed. You can check your version by running:
```powershell
node -v
```

### 2. Environment Configuration
The application comes pre-configured with robust default values in `.env`.
To run with your own database or custom keys, update `.env`:
- `PORT`: Server port (defaults to `5000` if blank)
- `MONGODB_URI`: Connect to a local or Atlas MongoDB (e.g. `mongodb://localhost:27017/nexus`). If left empty, the system runs with the in-memory or local JSON file fallback automatically.
- `JWT_SECRET`: Custom secure key for JWT signatures.

### 3. Install Dependencies
Dependencies are already installed. If you need to re-install, run:
```powershell
npm install
```

### 4. Boot the Server
Start the application server:
```powershell
npm start
```

Once running, navigate your web browser to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🔐 Testing Credentials

When the server starts on an empty database, it automatically seeds two testing accounts and six high-tech consumer catalog products so you can test features immediately:

### 👤 Customer Account
Browse the catalog, add products to the cart, complete checkout, and view the visual tracking stepper.
* **Email**: `user@ecommerce.com`
* **Password**: `user123`

### 🛡️ Administrator Account
Access the "Admin Panel" in the navigation bar to add products, modify stock levels, delete lines, and change order delivery statuses.
* **Email**: `admin@ecommerce.com`
* **Password**: `admin123`
