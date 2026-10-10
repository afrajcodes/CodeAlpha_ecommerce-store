# AuraLuxe Sri Lanka - Premium E-Commerce Store

A sleek, responsive, and modern full-stack E-Commerce web application built using **HTML5, CSS3, Vanilla JavaScript**, and a **Node.js / Express.js REST API**.

---

## 🌟 Key Features

### 1. 🛍️ Product Catalog & Smart Browsing
- **Categories**: All, Electronics, Fashion, Home & Living.
- **Real-Time Live Search** with debounce for instant lookup.
- **Dynamic Sorting**: Featured, Price (Low to High / High to Low), Customer Rating.
- **Product Quick View Modal** displaying high-res imagery, rating reviews, and real-time inventory count.
- **Sri Lankan Rupee (Rs. / LKR)** currency formatting across all views.

### 2. 🛒 Shopping Bag (Cart)
- Real-time cart drawer with quantity adjustments (`+` / `-`) and item removal.
- Persistent state using browser `localStorage`.
- **Coupon Code**: Apply **`SAVE10`** for an instant 10% discount.
- **Automated Calculations**: Subtotal, 5% estimated tax, and **Free Islandwide Delivery on orders over Rs. 5,000** (otherwise flat Rs. 350).

### 3. 👤 Customer Registration & Authentication
- Secure registration with Full Name, Email, Phone, Address, and Password.
- Password hashing powered by `bcryptjs`.
- Session management using **JSON Web Tokens (JWT)**.
- **1-Click Demo Login** button for instant testing.

### 4. 📦 Order Processing & Checkout Flow
- Automated customer shipping address pre-filling for logged-in users.
- **Flexible Payment Methods (Sri Lanka)**:
  - **Cash on Delivery (COD)** - Islandwide door-to-door delivery.
  - **Bank Transfer / Koko / Mintpay** - Direct account transfer.
  - **Credit / Debit Cards** - Visa, Mastercard, AMEX (Simulated).
- Real-time stock deduction upon order confirmation.
- Interactive **Order Confirmation receipt** with unique Order ID and estimated delivery date.
- **My Orders History** modal to track previous orders.

### 5. 🎨 Design & Visual Branding
- **Brand Name**: **AuraLuxe Sri Lanka** - Modern luxury aesthetic.
- **Custom Vector Logo**: Geometric monogram crest icon.
- **Subtle Ambient Background Watermark**: Light, elegant brand logo watermark repeating seamlessly in the background across all pages without blocking interaction.

---

## 📁 Project Structure

```text
ecommerce-store/
├── package.json              # Project dependencies & scripts
├── server.js                 # Express.js REST API & static server
├── data/                     # JSON Database store
│   ├── products.json         # Product catalog with LKR pricing
│   ├── users.json            # Registered customer accounts
│   └── orders.json           # Placed orders history
├── public/                   # Client-side web application
│   ├── index.html            # Main storefront HTML5
│   ├── css/
│   │   └── style.css         # Modern luxury styles with background watermark
│   └── js/
│       ├── app.js            # Catalog rendering, search, filters
│       ├── auth.js           # JWT authentication & session management
│       ├── cart.js           # Shopping bag state & calculations
│       └── orders.js         # Checkout, payment simulation & order tracking
└── README.md
```

---

## 🚀 How to Run

### Step 1: Open PowerShell or Command Prompt
Navigate to the project directory:
```powershell
cd c:\xampp\htdocs\ecommerce-store
```

### Step 2: Install Dependencies
If PowerShell script policy is restricted, use `npm.cmd`:
```powershell
npm.cmd install
```
*(Or run `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` once, then `npm install`)*

### Step 3: Start the Server
```powershell
npm.cmd start
```

### Step 4: Open in Web Browser
Visit:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🔑 Demo Account Credentials

- **Email:** `demo@example.com`
- **Password:** `password123`
- **Promo Coupon:** `SAVE10` (10% OFF)
