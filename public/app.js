// --- Core Frontend State ---
const state = {
  user: JSON.parse(localStorage.getItem('nexus_user')) || null,
  token: localStorage.getItem('nexus_token') || '',
  products: [],
  cart: JSON.parse(localStorage.getItem('nexus_cart')) || [],
  currentRoute: '#/'
};

// --- API Request Wrapper ---
const apiFetch = async (url, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || `API error: ${response.status}`);
  }

  return data;
};

// --- Toast System ---
const showToast = (message, type = 'success') => {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ';
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-msg">${message}</span>
  `;
  
  container.appendChild(toast);
  
  // Animate Entrance
  setTimeout(() => toast.classList.add('active'), 10);
  
  // Auto Remove
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
};

// --- Modal System ---
const openModal = (htmlContent) => {
  const modal = document.getElementById('global-modal');
  const body = document.getElementById('modal-body-target');
  body.innerHTML = htmlContent;
  modal.classList.add('active');
};

const closeModal = () => {
  const modal = document.getElementById('global-modal');
  modal.classList.remove('active');
};

// Listen for modal exit clicks
document.getElementById('global-modal').addEventListener('click', (e) => {
  if (e.target.id === 'global-modal') closeModal();
});

// --- User Profile Header Render ---
const updateAuthHeader = () => {
  const container = document.getElementById('auth-nav-container');
  const navOrders = document.getElementById('nav-orders');
  const navAdmin = document.getElementById('nav-admin');

  if (state.user) {
    // Show personal orders tab
    navOrders.style.display = 'block';

    // Show admin page tab if role matches
    if (state.user.role === 'admin') {
      navAdmin.style.display = 'block';
    } else {
      navAdmin.style.display = 'none';
    }

    const firstChar = state.user.name ? state.user.name.charAt(0).toUpperCase() : 'U';
    container.innerHTML = `
      <div class="user-profile-badge" id="profile-trigger">
        <div class="user-avatar">${firstChar}</div>
        <span>${state.user.name}</span>
        <span style="opacity: 0.5; font-size: 0.8rem; margin-left: 5px;">▼</span>
      </div>
    `;

    document.getElementById('profile-trigger').addEventListener('click', () => {
      // Toggle a simple sign-out modal
      openModal(`
        <div class="modal-header">
          <h2 class="modal-title">Account Sessions</h2>
          <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
        <p style="margin-bottom: 24px; color: var(--text-muted);">Logged in as: <strong>${state.user.name}</strong> (${state.user.email})</p>
        <div style="display: flex; gap: 15px; justify-content: flex-end;">
          <button class="btn btn-outline" onclick="closeModal()">Close</button>
          <button class="btn btn-accent" id="logout-confirm-btn">Log Out</button>
        </div>
      `);

      document.getElementById('logout-confirm-btn').addEventListener('click', () => {
        handleLogout();
        closeModal();
      });
    });
  } else {
    // Guest configuration
    navOrders.style.display = 'none';
    navAdmin.style.display = 'none';
    container.innerHTML = `
      <button class="btn btn-outline btn-sm" id="nav-login-btn">Sign In</button>
    `;
    document.getElementById('nav-login-btn').addEventListener('click', () => {
      window.location.hash = '#/login';
    });
  }
};

const handleLogout = () => {
  state.user = null;
  state.token = '';
  localStorage.removeItem('nexus_user');
  localStorage.removeItem('nexus_token');
  showToast('Logged out of secure session', 'info');
  updateAuthHeader();
  window.location.hash = '#/';
};

// --- Shopping Cart Core Managers ---
const saveCart = () => {
  localStorage.setItem('nexus_cart', JSON.stringify(state.cart));
  renderCartDrawer();
};

const updateCartBadge = () => {
  const badge = document.getElementById('global-cart-badge');
  const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = count;
};

const addToCart = (productId, name, price, quantity = 1, imageUrl = '') => {
  const existingItem = state.cart.find(item => item.productId === productId);
  
  // Find catalog item to check actual stock limit
  const product = state.products.find(p => p._id === productId);
  const maxStock = product ? product.stock : 999;
  
  const currentQty = existingItem ? existingItem.quantity : 0;
  if (currentQty + quantity > maxStock) {
    showToast(`Cannot add more. Only ${maxStock} items available in inventory`, 'error');
    return;
  }

  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    state.cart.push({
      productId,
      name,
      price,
      quantity,
      imageUrl
    });
  }
  
  saveCart();
  showToast(`Added '${name}' to shopping cart!`);
  
  // Auto open cart drawer for feedback
  openCartDrawer();
};

const updateCartItemQty = (productId, newQty) => {
  const index = state.cart.findIndex(item => item.productId === productId);
  if (index === -1) return;

  const product = state.products.find(p => p._id === productId);
  const maxStock = product ? product.stock : 999;

  if (newQty > maxStock) {
    showToast(`Limit reached: Only ${maxStock} items available in stock`, 'error');
    return;
  }

  if (newQty <= 0) {
    state.cart.splice(index, 1);
    showToast('Item removed from cart');
  } else {
    state.cart[index].quantity = newQty;
  }
  saveCart();
};

const removeCartItem = (productId) => {
  state.cart = state.cart.filter(item => item.productId !== productId);
  saveCart();
  showToast('Item removed from cart');
};

const clearCart = () => {
  state.cart = [];
  saveCart();
};

// Cart Drawer View DOM Render
const renderCartDrawer = () => {
  const list = document.getElementById('cart-items-list');
  const subtotalDisplay = document.getElementById('cart-subtotal-display');
  
  updateCartBadge();

  if (state.cart.length === 0) {
    list.innerHTML = `
      <div class="cart-empty-state">
        <div class="cart-empty-icon">🛒</div>
        <p>Your shopping cart is empty</p>
      </div>
    `;
    subtotalDisplay.textContent = '₹0.00';
    return;
  }

  let subtotal = 0;
  list.innerHTML = state.cart.map(item => {
    subtotal += item.price * item.quantity;
    
    // Fallback image if image URL missing or default
    const imgUrl = item.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100';

    return `
      <div class="cart-item">
        <img src="${imgUrl}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-info">
          <h4 class="cart-item-name">${item.name}</h4>
          <span class="cart-item-price">₹${item.price.toFixed(2)}</span>
          <div class="cart-item-qty-actions">
            <div class="cart-item-qty-control">
              <button class="cart-item-qty-btn" onclick="updateCartItemQty('${item.productId}', ${item.quantity - 1})">-</button>
              <span class="cart-item-qty-val">${item.quantity}</span>
              <button class="cart-item-qty-btn" onclick="updateCartItemQty('${item.productId}', ${item.quantity + 1})">+</button>
            </div>
            <button class="cart-item-delete" onclick="removeCartItem('${item.productId}')">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  subtotalDisplay.textContent = `₹${subtotal.toFixed(2)}`;
};

// Global Slide Actions
const openCartDrawer = () => {
  document.getElementById('cart-overlay').classList.add('active');
  document.getElementById('cart-drawer').classList.add('active');
};

const closeCartDrawer = () => {
  document.getElementById('cart-overlay').classList.remove('active');
  document.getElementById('cart-drawer').classList.remove('active');
};

// Register Cart drawer toggle listeners
document.getElementById('cart-toggle-btn').addEventListener('click', openCartDrawer);
document.getElementById('cart-close-btn').addEventListener('click', closeCartDrawer);
document.getElementById('cart-overlay').addEventListener('click', closeCartDrawer);
document.getElementById('checkout-btn').addEventListener('click', () => {
  closeCartDrawer();
  window.location.hash = '#/checkout';
});


// --- Dynamic View Controllers ---

// 1. Catalog Page View
const renderCatalogView = async () => {
  const appView = document.getElementById('app-view');
  
  appView.innerHTML = `
    <div class="hero-section">
      <h1 class="hero-title">Experience Premium Smart Hardware</h1>
      <p class="hero-subtitle">Discover tactical EDC gear, custom workspace acoustics, and intelligent wearables designed for modern developers.</p>
    </div>
    
    <div class="catalog-controls">
      <div class="search-box">
        <input type="text" id="catalog-search" class="search-input" placeholder="Search catalog items...">
      </div>
      <div class="category-filter-list" id="category-tabs-container">
        <!-- Rendered dynamically -->
      </div>
    </div>
    
    <div class="product-grid" id="catalog-products-container">
      <p style="text-align: center; grid-column: span 3; opacity: 0.5;">Loading products...</p>
    </div>
  `;

  try {
    const res = await apiFetch('/api/products');
    state.products = res.products;
    
    // Gather categories
    const categories = ['All', ...new Set(state.products.map(p => p.category))];
    let activeCategory = 'All';
    let searchQuery = '';

    const filterAndRenderProducts = () => {
      const container = document.getElementById('catalog-products-container');
      
      let filtered = state.products;
      if (activeCategory !== 'All') {
        filtered = filtered.filter(p => p.category === activeCategory);
      }
      if (searchQuery) {
        filtered = filtered.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
      }

      if (filtered.length === 0) {
        container.innerHTML = `<p style="text-align: center; grid-column: span 3; opacity: 0.5; padding: 40px 0;">No matching products found</p>`;
        return;
      }

      container.innerHTML = filtered.map(p => {
        const isOutOfStock = p.stock <= 0;
        const imgUrl = p.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400';
        
        return `
          <article class="product-card glass-panel">
            <div class="product-image-container">
              <span class="product-category-tag">${p.category}</span>
              <img src="${imgUrl}" alt="${p.name}" class="product-image">
            </div>
            <div class="product-info">
              <h3 class="product-name" onclick="window.location.hash = '#/product/${p._id}'">${p.name}</h3>
              <p class="product-desc-snippet">${p.description}</p>
              <div class="product-footer">
                <span class="product-price">₹${p.price.toFixed(2)}</span>
                ${isOutOfStock 
                  ? `<span class="out-of-stock-badge">Out of Stock</span>`
                  : `<button class="btn btn-primary btn-sm" onclick="addToCart('${p._id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, 1, '${p.imageUrl}')">Add to Cart</button>`
                }
              </div>
            </div>
          </article>
        `;
      }).join('');
    };

    // Render Categories
    const renderCategoryTabs = () => {
      const catContainer = document.getElementById('category-tabs-container');
      catContainer.innerHTML = categories.map(cat => `
        <button class="category-tab ${cat === activeCategory ? 'active' : ''}" data-cat="${cat}">
          ${cat}
        </button>
      `).join('');

      catContainer.querySelectorAll('.category-tab').forEach(btn => {
        btn.addEventListener('click', (e) => {
          activeCategory = e.target.dataset.cat;
          renderCategoryTabs();
          filterAndRenderProducts();
        });
      });
    };

    renderCategoryTabs();
    filterAndRenderProducts();

    // Search events
    document.getElementById('catalog-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      filterAndRenderProducts();
    });

  } catch (err) {
    showToast('Failed to load product catalog', 'error');
  }
};

// 2. Product Detail Page View
const renderProductDetailView = async (productId) => {
  const appView = document.getElementById('app-view');
  appView.innerHTML = `<p style="text-align: center; opacity: 0.5;">Loading product specifications...</p>`;

  try {
    const res = await apiFetch(`/api/products/${productId}`);
    const p = res.product;
    let selectedQuantity = 1;

    const imgUrl = p.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600';
    const isOutOfStock = p.stock <= 0;
    const stockClass = isOutOfStock ? 'stock-empty' : p.stock < 5 ? 'stock-low' : 'stock-good';
    const stockText = isOutOfStock ? 'Sold Out' : p.stock < 5 ? `Low Stock (${p.stock} remaining)` : `In Stock (${p.stock} available)`;

    appView.innerHTML = `
      <div class="product-detail-layout">
        <div class="detail-image-panel glass-panel">
          <img src="${imgUrl}" alt="${p.name}" class="detail-image">
        </div>
        <div class="detail-info-panel">
          <span class="detail-category">${p.category}</span>
          <h1 class="detail-name">${p.name}</h1>
          <div class="detail-price">₹${p.price.toFixed(2)}</div>
          
          <p class="detail-desc">${p.description}</p>
          
          <div class="detail-meta">
            <div class="meta-item">
              <span class="meta-label">Stock Status</span>
              <span class="meta-val ${stockClass}">${stockText}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Shipping Type</span>
              <span class="meta-val">Free Next-Day Air</span>
            </div>
          </div>

          <div class="detail-actions">
            ${isOutOfStock 
              ? `<button class="btn btn-outline" style="cursor: not-allowed; opacity: 0.5;" disabled>Product Sold Out</button>`
              : `
                <div class="quantity-control">
                  <button class="qty-btn" id="qty-dec">-</button>
                  <span class="qty-val" id="qty-display">1</span>
                  <button class="qty-btn" id="qty-inc">+</button>
                </div>
                <button class="btn btn-primary" id="detail-add-btn">Add to Cart</button>
              `
            }
          </div>
        </div>
      </div>
    `;

    if (!isOutOfStock) {
      const qtyDisplay = document.getElementById('qty-display');
      
      document.getElementById('qty-dec').addEventListener('click', () => {
        if (selectedQuantity > 1) {
          selectedQuantity--;
          qtyDisplay.textContent = selectedQuantity;
        }
      });

      document.getElementById('qty-inc').addEventListener('click', () => {
        if (selectedQuantity < p.stock) {
          selectedQuantity++;
          qtyDisplay.textContent = selectedQuantity;
        } else {
          showToast(`Limit reached: Only ${p.stock} items in stock`, 'error');
        }
      });

      document.getElementById('detail-add-btn').addEventListener('click', () => {
        addToCart(p._id, p.name, p.price, selectedQuantity, p.imageUrl);
      });
    }

  } catch (err) {
    appView.innerHTML = `
      <div style="text-align: center; padding: 40px 0;">
        <h2 style="margin-bottom:12px;">Product Details Unavailable</h2>
        <p style="color: var(--text-muted); margin-bottom: 20px;">${err.message}</p>
        <button class="btn btn-primary btn-sm" onclick="window.location.hash = '#/'">Return to Catalog</button>
      </div>
    `;
  }
};

// 3. User Authentication View (Login & Register)
const renderAuthView = (mode = 'login') => {
  const appView = document.getElementById('app-view');
  
  const isLogin = mode === 'login';
  
  appView.innerHTML = `
    <div class="auth-wrapper glass-panel">
      <div class="auth-header">
        <h1 class="auth-title">${isLogin ? 'Welcome Back' : 'Create Account'}</h1>
        <p class="auth-subtitle">${isLogin ? 'Securely access your Nexus order dashboard' : 'Join Nexus to manage and track next-gen orders'}</p>
      </div>
      
      <form id="auth-submit-form">
        ${!isLogin 
          ? `
            <div class="form-group">
              <label class="form-label" for="reg-name">Full Name</label>
              <input type="text" id="reg-name" class="form-input" placeholder="e.g. Alex Mercer" required>
            </div>
            `
          : ''
        }
        
        <div class="form-group">
          <label class="form-label" for="auth-email">Email Address</label>
          <input type="email" id="auth-email" class="form-input" placeholder="e.g. you@example.com" required>
        </div>
        
        <div class="form-group">
          <label class="form-label" for="auth-pass">Password</label>
          <input type="password" id="auth-pass" class="form-input" placeholder="••••••••" required>
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 10px;">
          ${isLogin ? 'Sign In Securely' : 'Complete Registration'}
        </button>
      </form>
      
      <p class="auth-footer-link">
        ${isLogin 
          ? `Don't have an account? <span class="auth-link" id="swap-auth-mode">Create account</span>`
          : `Already registered? <span class="auth-link" id="swap-auth-mode">Sign in</span>`
        }
      </p>
    </div>
  `;

  // Bind swapping link
  document.getElementById('swap-auth-mode').addEventListener('click', () => {
    renderAuthView(isLogin ? 'register' : 'login');
  });

  // Bind submission
  document.getElementById('auth-submit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-pass').value;
    
    try {
      if (isLogin) {
        // Authenticate
        const res = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        
        state.user = res.user;
        state.token = res.token;
        localStorage.setItem('nexus_user', JSON.stringify(res.user));
        localStorage.setItem('nexus_token', res.token);
        
        showToast(`Authenticated! Welcome back, ${res.user.name}`);
      } else {
        // Register
        const name = document.getElementById('reg-name').value;
        const res = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password })
        });
        
        state.user = res.user;
        state.token = res.token;
        localStorage.setItem('nexus_user', JSON.stringify(res.user));
        localStorage.setItem('nexus_token', res.token);
        
        showToast('Registration successful! Welcome to Nexus.');
      }
      
      updateAuthHeader();
      
      // Route routing after auth
      if (state.cart.length > 0) {
        window.location.hash = '#/checkout';
      } else {
        window.location.hash = '#/';
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
};

// 4. Checkout View Panel
const renderCheckoutView = () => {
  const appView = document.getElementById('app-view');

  // Verify auth session first
  if (!state.user) {
    showToast('Secure authentication required before checkout', 'info');
    renderAuthView('login');
    return;
  }

  if (state.cart.length === 0) {
    appView.innerHTML = `
      <div class="glass-panel" style="text-align: center; padding: 50px 24px; max-width: 600px; margin: 40px auto;">
        <div style="font-size: 3rem; margin-bottom: 20px;">🛒</div>
        <h2 style="margin-bottom:12px;">Checkout Unavailable</h2>
        <p style="color: var(--text-muted); margin-bottom: 24px;">Your shopping cart is currently empty. Add products first!</p>
        <button class="btn btn-primary" onclick="window.location.hash = '#/'">Browse Products</button>
      </div>
    `;
    return;
  }

  let subtotal = 0;
  const itemsHTML = state.cart.map(item => {
    subtotal += item.price * item.quantity;
    return `
      <div style="display: flex; justify-content: space-between; font-size: 0.95rem; margin-bottom: 12px; border-bottom: 1px dashed rgba(255,255,255,0.04); padding-bottom: 8px;">
        <span>${item.name} <span style="opacity: 0.5;">x${item.quantity}</span></span>
        <span style="font-weight:600;">₹${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `;
  }).join('');

  appView.innerHTML = `
    <h1 style="font-size: 2.2rem; font-weight: 700; margin-bottom: 30px;">Checkout Terminal</h1>
    
    <div class="checkout-layout">
      <!-- 1. Address Form Panel -->
      <form class="checkout-panel glass-panel" id="checkout-form">
        <h2 class="checkout-title">Shipping & Logistics</h2>
        
        <div class="checkout-grid">
          <div class="form-group grid-col-span-2">
            <label class="form-label" for="ship-street">Street Address</label>
            <input type="text" id="ship-street" class="form-input" placeholder="e.g. 104 Electronics Blvd, Suite 2" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="ship-city">City</label>
            <input type="text" id="ship-city" class="form-input" placeholder="e.g. New York" required>
          </div>
          
          <div class="form-group">
            <label class="form-label" for="ship-zip">Zip/Postal Code</label>
            <input type="text" id="ship-zip" class="form-input" placeholder="e.g. 10001" required>
          </div>
          
          <div class="form-group grid-col-span-2">
            <label class="form-label" for="ship-country">Country</label>
            <input type="text" id="ship-country" class="form-input" placeholder="e.g. United States" required>
          </div>
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 20px;">
          Confirm Order & Charge ₹${subtotal.toFixed(2)}
        </button>
      </form>

      <!-- 2. Order Summary Panel -->
      <div class="checkout-panel glass-panel" style="background: rgba(10, 14, 23, 0.4);">
        <h2 class="checkout-title">Order Summary</h2>
        
        <div style="margin-bottom: 24px; max-height: 240px; overflow-y: auto; padding-right: 8px;">
          ${itemsHTML}
        </div>
        
        <div class="checkout-summary-item">
          <span>Cart Subtotal</span>
          <span>₹${subtotal.toFixed(2)}</span>
        </div>
        <div class="checkout-summary-item">
          <span>Premium Shipping</span>
          <span style="color: var(--success); font-weight: 500;">FREE</span>
        </div>
        
        <div class="checkout-summary-total">
          <span>Grand Total</span>
          <span>₹${subtotal.toFixed(2)}</span>
        </div>
      </div>
    </div>
  `;

  // Bind Submit Action
  document.getElementById('checkout-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const street = document.getElementById('ship-street').value;
    const city = document.getElementById('ship-city').value;
    const zipCode = document.getElementById('ship-zip').value;
    const country = document.getElementById('ship-country').value;
    
    const itemsPayload = state.cart.map(i => ({
      productId: i.productId,
      name: i.name,
      price: i.price,
      quantity: i.quantity
    }));

    try {
      showToast('Processing transactional ledger...', 'info');
      
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: itemsPayload,
          shippingAddress: { street, city, zipCode, country }
        })
      });
      
      clearCart();
      showToast('Order secured successfully! Ledger generated.');
      window.location.hash = '#/orders';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
};

// 5. Orders List & Visual Tracking View
const renderOrdersView = async () => {
  const appView = document.getElementById('app-view');

  if (!state.user) {
    showToast('Please log in to view your orders', 'info');
    renderAuthView('login');
    return;
  }

  appView.innerHTML = `
    <div class="orders-header">
      <h1 style="font-size: 2.2rem; font-weight: 700; margin-bottom: 8px;">Your Orders</h1>
      <p style="color: var(--text-muted);">Real-time tracking of active shipments and billing archives.</p>
    </div>
    <div id="orders-container">
      <p style="text-align: center; opacity: 0.5; padding: 40px 0;">Loading shipment tracking...</p>
    </div>
  `;

  try {
    const res = await apiFetch('/api/orders/my-orders');
    const container = document.getElementById('orders-container');
    
    if (res.orders.length === 0) {
      container.innerHTML = `
        <div class="glass-panel" style="text-align: center; padding: 50px 24px; max-width: 600px; margin: 0 auto;">
          <div style="font-size: 3rem; margin-bottom: 20px;">📦</div>
          <h2 style="margin-bottom:12px;">No Orders Logged</h2>
          <p style="color: var(--text-muted); margin-bottom: 24px;">You haven't placed any shopping orders yet. View our inventory to get started.</p>
          <button class="btn btn-primary" onclick="window.location.hash = '#/'">Browse Products</button>
        </div>
      `;
      return;
    }

    container.innerHTML = res.orders.map(order => {
      const date = new Date(order.createdAt).toLocaleDateString(undefined, {
        year: 'numeric', month: 'long', day: 'numeric'
      });

      const itemsList = order.items.map(i => `
        <div class="order-item-row">
          <span>${i.name} <span class="order-item-qty">x${i.quantity}</span></span>
          <span style="font-weight: 500;">₹${(i.price * i.quantity).toFixed(2)}</span>
        </div>
      `).join('');

      // Status Stepper Progress Computations
      const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered'];
      const statusIdx = statuses.indexOf(order.status);
      const isCancelled = order.status === 'Cancelled';
      
      let stepProgressWidth = '0%';
      if (!isCancelled && statusIdx >= 0) {
        stepProgressWidth = `${(statusIdx / (statuses.length - 1)) * 100}%`;
      }

      const stepsHTML = statuses.map((st, i) => {
        let stepClass = '';
        if (!isCancelled) {
          if (i === statusIdx) {
            stepClass = 'active';
          } else if (i < statusIdx) {
            stepClass = 'completed';
          }
        }
        
        return `
          <div class="tracker-step ${stepClass}">
            <div class="tracker-dot">${i + 1}</div>
            <div class="tracker-label">${st}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="order-card glass-panel">
          <!-- Card Header details -->
          <div class="order-card-header">
            <div class="order-meta-info">
              <div class="order-meta-item">
                <span class="order-meta-label">Order Logged</span>
                <span class="order-meta-val">${date}</span>
              </div>
              <div class="order-meta-item">
                <span class="order-meta-label">Total Amount</span>
                <span class="order-meta-val">₹${order.totalAmount.toFixed(2)}</span>
              </div>
              <div class="order-meta-item">
                <span class="order-meta-label">Order Reference ID</span>
                <span class="order-meta-val" style="font-family: monospace; color: var(--primary);">${order._id}</span>
              </div>
            </div>
            
            <div>
              <span class="order-status-badge badge-${order.status.toLowerCase()}">${order.status}</span>
            </div>
          </div>

          <div class="order-card-body">
            <!-- Items Rows -->
            <div class="order-items-summary">
              ${itemsList}
            </div>

            <!-- Stepper Progress Tracker -->
            ${isCancelled 
              ? `
                <div style="background: rgba(244,63,94,0.06); border: 1px solid rgba(244,63,94,0.15); padding: 14px 20px; border-radius: var(--border-radius-sm); text-align: center; color: var(--accent); font-weight: 500;">
                  This order was cancelled. Restocking has been completed.
                </div>
                `
              : `
                <div class="order-tracker-stepper">
                  <div class="tracker-progress-line" style="width: ${stepProgressWidth};"></div>
                  ${stepsHTML}
                </div>
                `
            }
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    showToast('Failed to load tracking dashboard', 'error');
  }
};

// 6. Admin Control View Dashboard (Inventory CRUD & Orders Status Adjust)
const renderAdminView = async (activeTab = 'products') => {
  const appView = document.getElementById('app-view');

  if (!state.user || state.user.role !== 'admin') {
    showToast('Access denied. Administrator privileges required', 'error');
    window.location.hash = '#/';
    return;
  }

  appView.innerHTML = `
    <h1 style="font-size: 2.2rem; font-weight: 700; margin-bottom: 30px;">Admin Operations Terminal</h1>
    
    <div class="admin-layout">
      <!-- Left sidebar operations list -->
      <aside class="admin-sidebar">
        <button class="admin-sidebar-btn ${activeTab === 'products' ? 'active' : ''}" id="admin-tab-products">
          📦 Product Inventory
        </button>
        <button class="admin-sidebar-btn ${activeTab === 'orders' ? 'active' : ''}" id="admin-tab-orders">
          📊 Customer Orders
        </button>
      </aside>

      <!-- Right dynamic dashboard panel -->
      <div class="admin-main-view glass-panel" style="padding: 30px;" id="admin-panel-viewport">
        <p style="text-align: center; opacity: 0.5;">Loading dashboard logs...</p>
      </div>
    </div>
  `;

  // Bind Sidebar selectors
  document.getElementById('admin-tab-products').addEventListener('click', () => renderAdminView('products'));
  document.getElementById('admin-tab-orders').addEventListener('click', () => renderAdminView('orders'));

  const viewport = document.getElementById('admin-panel-viewport');

  if (activeTab === 'products') {
    viewport.innerHTML = `
      <div class="admin-section-header">
        <h2 class="admin-section-title">Product Inventory System</h2>
        <button class="btn btn-primary btn-sm" id="admin-add-product-btn">Add New Product</button>
      </div>
      
      <div class="admin-table-container">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Preview</th>
              <th>Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="admin-product-rows">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </div>
    `;

    try {
      const res = await apiFetch('/api/products');
      const tbody = document.getElementById('admin-product-rows');
      
      tbody.innerHTML = res.products.map(p => `
        <tr>
          <td><img src="${p.imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100'}" class="admin-table-img"></td>
          <td style="font-weight:600;">${p.name}</td>
          <td>${p.category}</td>
          <td>₹${p.price.toFixed(2)}</td>
          <td style="font-weight:600; color: ${p.stock <= 0 ? 'var(--accent)' : p.stock < 5 ? 'var(--warning)' : 'var(--success)'};">${p.stock}</td>
          <td>
            <div class="admin-actions-cell">
              <button class="btn btn-outline btn-sm" onclick="triggerEditProduct('${p._id}')">Edit</button>
              <button class="btn btn-accent btn-sm" onclick="triggerDeleteProduct('${p._id}', '${p.name.replace(/'/g, "\\'")}')">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');

      // Add Product Modal trigger binding
      document.getElementById('admin-add-product-btn').addEventListener('click', () => triggerAddProductModal());

    } catch (err) {
      showToast('Failed to populate inventory ledger', 'error');
    }
  } else {
    // Orders tab
    viewport.innerHTML = `
      <div class="admin-section-header">
        <h2 class="admin-section-title">Customer Order Full Ledger</h2>
      </div>
      
      <div class="admin-table-container">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Reference ID</th>
              <th>Customer Name</th>
              <th>Order Date</th>
              <th>Price Total</th>
              <th>Shipping status</th>
            </tr>
          </thead>
          <tbody id="admin-order-rows">
            <!-- Dynamically populated -->
          </tbody>
        </table>
      </div>
    `;

    try {
      const res = await apiFetch('/api/orders');
      const tbody = document.getElementById('admin-order-rows');
      
      if (res.orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; opacity: 0.5;">No customer orders placed yet</td></tr>`;
        return;
      }

      tbody.innerHTML = res.orders.map(o => {
        const date = new Date(o.createdAt).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', year: 'numeric'
        });
        
        return `
          <tr>
            <td style="font-family: monospace; font-size: 0.82rem; color: var(--primary);">${o._id}</td>
            <td style="font-weight: 600;">${o.userName}</td>
            <td>${date}</td>
            <td style="font-weight: 600;">₹${o.totalAmount.toFixed(2)}</td>
            <td>
              <select class="admin-select-status" data-id="${o._id}">
                <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Processing" ${o.status === 'Processing' ? 'selected' : ''}>Processing</option>
                <option value="Shipped" ${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
              </select>
            </td>
          </tr>
        `;
      }).join('');

      // Status updates bindings
      tbody.querySelectorAll('.admin-select-status').forEach(select => {
        select.addEventListener('change', async (e) => {
          const orderId = e.target.dataset.id;
          const newStatus = e.target.value;
          
          try {
            await apiFetch(`/api/orders/${orderId}/status`, {
              method: 'PUT',
              body: JSON.stringify({ status: newStatus })
            });
            showToast(`Order status updated to '${newStatus}'`);
            renderAdminView('orders');
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });

    } catch (err) {
      showToast('Failed to populate customer billing ledger', 'error');
    }
  }
};

// --- Admin Subroutines (Add / Edit / Delete Forms) ---

const triggerAddProductModal = () => {
  openModal(`
    <div class="modal-header">
      <h2 class="modal-title">Inventory: New Product</h2>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <form id="add-product-form">
      <div class="form-group">
        <label class="form-label" for="add-p-name">Product Name</label>
        <input type="text" id="add-p-name" class="form-input" required>
      </div>
      <div class="form-group">
        <label class="form-label" for="add-p-category">Category</label>
        <input type="text" id="add-p-category" class="form-input" placeholder="e.g. Wearables" required>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        <div class="form-group">
          <label class="form-label" for="add-p-price">Price (₹)</label>
          <input type="number" id="add-p-price" class="form-input" step="0.01" min="0" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="add-p-stock">Stock Units</label>
          <input type="number" id="add-p-stock" class="form-input" min="0" required>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="add-p-image">Image URL</label>
        <input type="url" id="add-p-image" class="form-input" placeholder="https://unsplash.com/...">
      </div>
      <div class="form-group">
        <label class="form-label" for="add-p-desc">Rich Description</label>
        <textarea id="add-p-desc" class="form-input" style="height: 100px; resize: none;" required></textarea>
      </div>
      <div style="display:flex; justify-content:flex-end; gap: 15px; margin-top: 10px;">
        <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Product</button>
      </div>
    </form>
  `);

  document.getElementById('add-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = document.getElementById('add-p-name').value;
    const category = document.getElementById('add-p-category').value;
    const price = document.getElementById('add-p-price').value;
    const stock = document.getElementById('add-p-stock').value;
    const imageUrl = document.getElementById('add-p-image').value;
    const description = document.getElementById('add-p-desc').value;

    try {
      await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({ name, category, price, stock, imageUrl, description })
      });
      showToast(`Product '${name}' registered successfully`);
      closeModal();
      renderAdminView('products');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
};

const triggerEditProduct = async (productId) => {
  try {
    const res = await apiFetch(`/api/products/${productId}`);
    const p = res.product;

    openModal(`
      <div class="modal-header">
        <h2 class="modal-title">Inventory: Modify Product</h2>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <form id="edit-product-form">
        <div class="form-group">
          <label class="form-label" for="edit-p-name">Product Name</label>
          <input type="text" id="edit-p-name" class="form-input" value="${p.name}" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="edit-p-category">Category</label>
          <input type="text" id="edit-p-category" class="form-input" value="${p.category}" required>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
          <div class="form-group">
            <label class="form-label" for="edit-p-price">Price (₹)</label>
            <input type="number" id="edit-p-price" class="form-input" step="0.01" min="0" value="${p.price}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-p-stock">Stock Units</label>
            <input type="number" id="edit-p-stock" class="form-input" min="0" value="${p.stock}" required>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="edit-p-image">Image URL</label>
          <input type="url" id="edit-p-image" class="form-input" value="${p.imageUrl || ''}">
        </div>
        <div class="form-group">
          <label class="form-label" for="edit-p-desc">Rich Description</label>
          <textarea id="edit-p-desc" class="form-input" style="height: 100px; resize: none;" required>${p.description}</textarea>
        </div>
        <div style="display:flex; justify-content:flex-end; gap: 15px; margin-top: 10px;">
          <button type="button" class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button type="submit" class="btn btn-primary">Update Product</button>
        </div>
      </form>
    `);

    document.getElementById('edit-product-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('edit-p-name').value;
      const category = document.getElementById('edit-p-category').value;
      const price = document.getElementById('edit-p-price').value;
      const stock = document.getElementById('edit-p-stock').value;
      const imageUrl = document.getElementById('edit-p-image').value;
      const description = document.getElementById('edit-p-desc').value;

      try {
        await apiFetch(`/api/products/${productId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, category, price, stock, imageUrl, description })
        });
        showToast('Product modified successfully');
        closeModal();
        renderAdminView('products');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const triggerDeleteProduct = (productId, productName) => {
  openModal(`
    <div class="modal-header">
      <h2 class="modal-title">Inventory: Restock Audit</h2>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p style="margin-bottom: 24px; color: var(--text-muted);">Are you absolutely sure you want to delete product <strong>'${productName}'</strong> from inventory catalogs?</p>
    <div style="display: flex; gap: 15px; justify-content: flex-end;">
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
      <button class="btn btn-accent" id="delete-confirm-btn">Confirm Deletion</button>
    </div>
  `);

  document.getElementById('delete-confirm-btn').addEventListener('click', async () => {
    try {
      await apiFetch(`/api/products/${productId}`, {
        method: 'DELETE'
      });
      showToast('Product removed from catalog');
      closeModal();
      renderAdminView('products');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
};


// --- SPA Router System ---
const routes = {
  '#/': renderCatalogView,
  '#/product/:id': renderProductDetailView,
  '#/login': () => renderAuthView('login'),
  '#/checkout': renderCheckoutView,
  '#/orders': renderOrdersView,
  '#/admin': () => renderAdminView('products')
};

const matchRoute = () => {
  const hash = window.location.hash || '#/';
  state.currentRoute = hash;

  // Render cart overlays if needed
  renderCartDrawer();
  updateAuthHeader();

  // Close any open navigation overlays
  closeCartDrawer();

  // Update navbar items active statuses
  const navHome = document.getElementById('nav-home');
  const navOrders = document.getElementById('nav-orders');
  const navAdmin = document.getElementById('nav-admin');

  navHome.classList.remove('active');
  navOrders.classList.remove('active');
  navAdmin.classList.remove('active');

  if (hash === '#/') navHome.classList.add('active');
  else if (hash === '#/orders') navOrders.classList.add('active');
  else if (hash.startsWith('#/admin')) navAdmin.classList.add('active');

  // Exact matching first
  if (routes[hash]) {
    routes[hash]();
    return;
  }

  // Regex dynamic routing matching (e.g. /product/:id)
  const productDetailMatch = hash.match(/^#\/product\/([a-zA-Z0-9]+)$/);
  if (productDetailMatch) {
    const id = productDetailMatch[1];
    routes['#/product/:id'](id);
    return;
  }

  // Fallback default redirect
  window.location.hash = '#/';
};

// Listen to Hash Changes
window.addEventListener('hashchange', matchRoute);

// Bootstrap execution
window.addEventListener('DOMContentLoaded', () => {
  matchRoute();
});
