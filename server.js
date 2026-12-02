const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'auraluxe_secret_jwt_key_2026';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Data directory and paths (use writable /tmp on Vercel serverless)
const SEED_DATA_DIR = path.join(__dirname, 'data');
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'auraluxe-data') : SEED_DATA_DIR;
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// Ensure data folder and files exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readData(filePath, defaultData = []) {
  try {
    if (!fs.existsSync(filePath)) {
      const seedFile = path.join(SEED_DATA_DIR, path.basename(filePath));
      if (IS_VERCEL && fs.existsSync(seedFile)) {
        fs.copyFileSync(seedFile, filePath);
      } else {
        fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf-8');
        return defaultData;
      }
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return defaultData;
  }
}

function writeData(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    return false;
  }
}

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired session token.' });
    }
    req.user = decoded;
    next();
  });
}

// Optional Auth (for guest or logged-in users)
function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (!err) {
        req.user = decoded;
      }
      next();
    });
  } else {
    next();
  }
}

// ==========================================
// 1. PRODUCTS API
// ==========================================

// Get all products with search & category filter
app.get('/api/products', (req, res) => {
  const { category, search, sortBy } = req.query;
  let products = readData(PRODUCTS_FILE);

  if (category && category !== 'All') {
    products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase().trim();
    products = products.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  if (sortBy === 'price-asc') {
    products.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    products.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'rating') {
    products.sort((a, b) => b.rating - a.rating);
  }

  res.json({
    success: true,
    count: products.length,
    currency: 'LKR',
    products
  });
});

// Get single product
app.get('/api/products/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const products = readData(PRODUCTS_FILE);
  const product = products.find(p => p.id === id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  res.json({ success: true, product });
});

// Get categories
app.get('/api/categories', (req, res) => {
  const products = readData(PRODUCTS_FILE);
  const categories = ['All', ...new Set(products.map(p => p.category))];
  res.json({ success: true, categories });
});

// ==========================================
// 2. USER AUTHENTICATION API
// ==========================================

// User Registration
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, phone, address } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Full name, email, and password are required.' 
    });
  }

  const users = readData(USERS_FILE);
  const normalizedEmail = email.toLowerCase().trim();

  // Check if user already exists
  const existingUser = users.find(u => u.email.toLowerCase() === normalizedEmail);
  if (existingUser) {
    return res.status(400).json({ 
      success: false, 
      message: 'This email is already registered. Please log in.' 
    });
  }

  // Hash password
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  const newUser = {
    id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    phone: phone ? phone.trim() : '',
    address: address ? address.trim() : '',
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  writeData(USERS_FILE, users);

  // Generate Token
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, name: newUser.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.status(201).json({
    success: true,
    message: 'Account created successfully! Welcome to AuraLuxe.',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      address: newUser.address
    }
  });
});

// User Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Please provide both email and password.' 
    });
  }

  const users = readData(USERS_FILE);
  const normalizedEmail = email.toLowerCase().trim();
  const user = users.find(u => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid email or password.' 
    });
  }

  const isPasswordValid = bcrypt.compareSync(password, user.passwordHash);
  if (!isPasswordValid) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid email or password.' 
    });
  }

  // Generate Token
  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    message: 'Welcome back! You have logged in successfully.',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || ''
    }
  });
});

// Current User Profile
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const users = readData(USERS_FILE);
  const user = users.find(u => u.id === req.user.id);

  if (!user) {
    return res.status(404).json({ success: false, message: 'User profile not found.' });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      address: user.address || ''
    }
  });
});

// ==========================================
// 3. ORDER PROCESSING API
// ==========================================

// Create Order (Checkout)
app.post('/api/orders', optionalAuth, (req, res) => {
  const { items, customerName, customerEmail, phone, shippingAddress, paymentMethod, couponCode } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'Your shopping cart is empty.' 
    });
  }

  if (!customerName || !shippingAddress || !paymentMethod) {
    return res.status(400).json({ 
      success: false, 
      message: 'Customer name, delivery address, and payment method are required.' 
    });
  }

  const products = readData(PRODUCTS_FILE);
  const validatedItems = [];
  let subtotal = 0;

  // Validate items and verify prices against database
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    if (!product) {
      return res.status(400).json({ 
        success: false, 
        message: `Product with ID ${item.id} not found.` 
      });
    }

    if (product.stock < item.quantity) {
      return res.status(400).json({ 
        success: false, 
        message: `Insufficient stock for "${product.name}". Only ${product.stock} units remaining.` 
      });
    }

    const itemTotal = product.price * item.quantity;
    subtotal += itemTotal;

    // Reduce stock
    product.stock -= item.quantity;

    validatedItems.push({
      productId: product.id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity: item.quantity,
      itemTotal
    });
  }

  // Calculate discounts, taxes, and shipping in LKR
  let discount = 0;
  if (couponCode === 'SAVE10') {
    discount = Math.round(subtotal * 0.10); // 10% discount
  }

  // Free shipping above Rs. 5,000, else flat Rs. 350
  const shippingFee = (subtotal - discount) >= 5000 ? 0 : 350;
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = Math.round(taxableAmount * 0.05); // 5% VAT / GST
  const grandTotal = Math.max(0, subtotal - discount + shippingFee + tax);

  const orders = readData(ORDERS_FILE);
  const orderId = 'AL-LK-' + Date.now().toString().slice(-6) + '-' + Math.floor(100 + Math.random() * 900);

  const newOrder = {
    orderId,
    userId: req.user ? req.user.id : null,
    customerName: customerName.trim(),
    customerEmail: customerEmail ? customerEmail.trim() : (req.user ? req.user.email : ''),
    phone: phone ? phone.trim() : '',
    shippingAddress: shippingAddress.trim(),
    paymentMethod, // 'COD', 'BANK', 'CARD'
    paymentStatus: paymentMethod === 'COD' ? 'Pending (Cash on Delivery)' : 'Paid (Verified)',
    currency: 'LKR',
    items: validatedItems,
    subtotal,
    discount,
    shippingFee,
    tax,
    grandTotal,
    orderStatus: 'Confirmed & Processing',
    createdAt: new Date().toISOString()
  };

  orders.unshift(newOrder); // newest first

  // Save updated products (stock deducted) & orders
  writeData(PRODUCTS_FILE, products);
  writeData(ORDERS_FILE, orders);

  res.status(201).json({
    success: true,
    message: 'Your order has been placed successfully!',
    order: newOrder
  });
});

// Get User's Orders
app.get('/api/orders/my-orders', authenticateToken, (req, res) => {
  const orders = readData(ORDERS_FILE);
  const userOrders = orders.filter(o => o.userId === req.user.id);

  res.json({
    success: true,
    orders: userOrders
  });
});

// Get Order Details by ID
app.get('/api/orders/:orderId', (req, res) => {
  const { orderId } = req.params;
  const orders = readData(ORDERS_FILE);
  const order = orders.find(o => o.orderId === orderId);

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  res.json({ success: true, order });
});

// Fallback to index.html for single page layout
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server when run directly; export app for Vercel serverless
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`✨ AuraLuxe Store Server is running on:`);
    console.log(`   http://localhost:${PORT}`);
    console.log(`=========================================`);
  });
}

module.exports = app;
