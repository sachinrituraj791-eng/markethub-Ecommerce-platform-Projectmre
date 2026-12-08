# 🛒 MarketHub — Multi-Vendor E-Commerce Platform
Live Deployment URL: https://sachinrituraj791-eng.github.io/markethub-Ecommerce-platform-Projectmre/

> **An Enterprise-Grade Multi-Vendor E-Commerce Platform powered by Java Servlet Architecture, JDBC Relational Database Engine, Recharts Visual Dashboard, Gemini AI Assistant, and React 19.**

[![Stack](https://img.shields.io/badge/Stack-Java%20Servlets%20%2B%20JDBC%20%2B%20SQL-orange.svg)](#architecture)
[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%7C%20TypeScript%20%7C%20Tailwind%20v4-blue.svg)](#frontend)
[![Visual Analytics](https://img.shields.io/badge/Analytics-Recharts%20Visual%20Dashboard-indigo.svg)](#recharts-visual-seller-dashboard)
[![AI Assistant](https://img.shields.io/badge/AI%20Chatbot-Gemini%203.8%20Flash-emerald.svg)](#ai-shopping-assistant)
[![Theme](https://img.shields.io/badge/Theme-Light%20%26%20Dark%20Mode-purple.svg)](#dark--light-mode)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#)

---

## 📋 Table of Contents
1. [Project Overview](#-project-overview)
2. [System Architecture](#-system-architecture)
3. [Key Features & Functional Breakdown](#-key-features--functional-breakdown)
   - [1. Recharts Visual Seller Dashboard](#1-recharts-visual-seller-dashboard)
   - [2. Buyer Storefront & Multi-Facet Filtering](#2-buyer-storefront--multi-facet-filtering)
   - [3. Side-by-Side Product Comparison (Up to 3 Items)](#3-side-by-side-product-comparison-up-to-3-items)
   - [4. Dynamic Price Range Filter & Sorting Dropdown](#4-dynamic-price-range-filter--sorting-dropdown)
   - [5. Vendor Order Management & CSV Export](#5-vendor-order-management--csv-export)
   - [6. Advanced Indian Payment Gateway](#6-advanced-indian-payment-gateway)
   - [7. Platform Administration & Governance](#7-platform-administration--governance)
   - [8. AI Shopping Assistant (चैटबॉट / सहायक)](#8-ai-shopping-assistant-चैटबॉट--सहायक)
   - [9. Dark & Light Theme System](#9-dark--light-theme-system)
4. [Java Servlet & JDBC Backend Internals](#-java-servlet--jdbc-backend-internals)
   - [`HttpServlet` & `HttpSession` Architecture](#httpservlet--httpsession-architecture)
   - [`DatabaseManager` & ACID Transactions](#databasemanager--acid-transactions)
   - [Live JDBC Inspector Drawer](#live-jdbc-inspector-drawer)
5. [Database Schema (DDL)](#-database-schema-ddl)
6. [REST API & Servlet Mapping](#-rest-api--servlet-mapping)
7. [Codebase Structure](#-codebase-structure)
8. [Demo Credentials & Personas](#-demo-credentials--personas)
9. [Getting Started & Local Execution](#-getting-started--local-execution)
10. [Evaluator & Hackathon Guide](#-evaluator--hackathon-guide)
---

## 🌟 Project Overview
**MarketHub** is an enterprise-grade multi-vendor e-commerce application developed for high concurrency, transactional safety, and responsive user interaction. 

It replicates an authentic enterprise Java backend architecture utilizing:
- **Java Servlets (`HttpServlet`)** for HTTP request/response lifecycles, JSON payload serialization, and filter chaining.
- **JDBC (`DatabaseManager`)** with parameterized `PreparedStatement` preventing SQL injection and atomic ACID transactions (`setAutoCommit(false)`, `commit()`, `rollback()`) for inventory decrement and order generation.
- **Relational SQL Database** maintaining normalized schemas for users, products, orders, order items, reviews, and notifications.
- **Visual Analytics with Recharts** plotting daily sales curves, product performance leaderboards, and an end-to-end 5-stage e-commerce conversion funnel.
- **Gemini 3.8 Flash AI Assistant** for bilingual (Hindi & English) customer support, live order tracking, and intelligent product recommendations.

---

## 🏛️ System Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   React 19 + TypeScript + Tailwind v4                    │
│   (Storefront, Seller Dashboard, Admin Panel, AI Chatbot, Checkout)      │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ HTTP / JSON (Cookie: JSESSIONID)
┌────────────────────────────────────▼─────────────────────────────────────┐
│                          Node / Express Gateway                          │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           │                  Servlet Filter Chain             │
           │  • LoggingFilter (Request Auditing & Timing)      │
           │  • SessionFilter (JSESSIONID Lifecycle)           │
           │  • RoleAuthorizationFilter (RBAC Security)        │
           └─────────────────────────┬─────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           │                   Java Servlets                   │
           │  • ProductServlet    • OrderServlet               │
           │  • AuthServlet       • UserServlet                │
           │  • ReviewServlet     • ChatServlet (Gemini AI)    │
           │  • DevServlet (Live JDBC Inspector)               │
           └─────────────────────────┬─────────────────────────┘
                                     │
┌────────────────────────────────────▼─────────────────────────────────────┐
│                        JDBC Connection & Manager                         │
│  • PreparedStatement Parameter Binding (?, ?, ?)                         │
│  • ACID Transaction Control (setAutoCommit, commit, rollback)            │
│  • In-Memory Relational Engine (sql.js / SQLite / MySQL DDL)             │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Key Features & Functional Breakdown

### 1. Recharts Visual Seller Dashboard
Integrated inside `SellerDashboard.tsx` (as the default `Visual Dashboard` overview tab) and `SellerAnalytics.tsx`:
- **Real-Time Sales Trends (AreaChart):**
  - Displays daily gross revenue in Indian Rupees (₹) and unit volume over **Last 7 Days**, **Last 14 Days**, or **Last 30 Days**.
  - Toggle between **Both**, **Revenue (₹)**, or **Volume (Units)**.
  - Interactive tooltip with date, revenue, units sold, and estimated conversion rate.
- **Top-Performing Products Breakdown (BarChart):**
  - Ranks vendor listings with dynamic metric selector: **By Revenue (₹)**, **By Units Sold**, or **By Conversion Rate (%)**.
  - Detailed product leaderboard cards displaying product thumbnail, rank badge (#1, #2, #3), unit sales, inventory health, and conversion rate.
- **E-Commerce Conversion Rate Funnel:**
  - 5-stage conversion funnel:
    1. *Catalogue Impressions* (100% baseline)
    2. *Product Detail Views* (44.2% CTR)
    3. *Added to Cart* (28.5% cart add rate)
    4. *Initiated Checkout* (48.5% reach checkout)
    5. *Completed Orders* (68.0% checkout completion, overall ~3.4% store conversion rate)
  - Daily Conversion Rate trend chart (Recharts LineChart).
  - Device conversion breakdown across Mobile Web, Desktop Web, and Tablet.

---

### 2. Buyer Storefront & Multi-Facet Filtering
- **Extensive Catalog:** 50 diverse products across 7 categories (*Electronics, Home, Fashion, Books, Sports, Beauty, Accessories*).
- **Search & Multi-Facet Filtering:** Live search by title/vendor, category tabs, min/max price range, minimum rating filter (4★+), and in-stock toggles.
- **Cart & Saved for Later:** Full cart drawer with quantity counters, coupon code engine (`WELCOME50`, `SAVE10`, `FESTIVE20`), and free delivery threshold indicator.
- **Wishlist Management:** Dedicated saved items modal with instant move-to-cart capability.
- **Order Tracking:** Visual timeline tracking (`Placed` → `Confirmed` → `Packed` → `Shipped` → `Out for Delivery` → `Delivered`) with delivery estimation.

---

### 3. Product Review & Rating System with Live Card Updates
- **Interactive Review Submission Form:** Located inside `ProductDetailModal.tsx`, allowing verified buyers to submit 1 to 5 star ratings with hover preview effects and descriptive rating labels (*1/5 Poor* to *5/5 Excellent*), reviewer name, review title, and detailed feedback comment.
- **Rating Summary Dashboard:** Visual display of the product's overall average rating (e.g., `4.8` out of `5.0`), total ratings count, recommendation percentage, and 5-star to 1-star percentage distribution progress bars with interactive filtering.
- **Real-Time Database Recalculation:** Submitting a review immediately recalculates `AVG(rating)` and `COUNT(*)` in the database through an ACID transaction, instantly updating the average rating and review count across all Storefront product cards (`ProductCard.tsx`).
- **Helpful Vote System:** Allows buyers to vote on whether customer reviews were helpful with real-time feedback counters.

---

### 4. Side-by-Side Product Comparison (Up to 3 Items)
- **Selection Tray:** Floating bottom dock with thumbnail badges, count indicator, "Clear All", and "Compare Now" button.
- **Comparison Modal:** Side-by-side comparison matrix highlighting:
  - **Lowest Price** badge automatically computed.
  - **Highest Rated** badge.
  - Discount percentages and original MSRP.
  - Stock levels, seller names, and detailed specifications (battery, warranty, material, weight).
  - Direct 1-click Add-to-Cart for any compared product.

---

### 4. Dynamic Price Range Filter & Sorting Dropdown
- **Dynamic Price Range Slider:** Dual-thumb slider with min/max budget boundaries (₹0 to ₹50,000+).
- **Quick Budget Chips:** One-click presets for common price tiers (*Under ₹1,000*, *₹1,000–₹5,000*, *₹5,000–₹15,000*, *Above ₹15,000*).
- **Sorting Dropdown:**
  - `price_asc`: Price: Low to High
  - `price_desc`: Price: High to Low
  - `newest`: Newest Arrivals
  - `rating`: Customer Rating
  - `featured`: Featured / Recommended

---

### 5. Vendor Order Management & CSV Export
- **Order Fulfillment States:** Advancing orders through:
  $$\text{Placed} \longrightarrow \text{Confirmed} \longrightarrow \text{Packed} \longrightarrow \text{Shipped} \longrightarrow \text{Out for Delivery} \longrightarrow \text{Delivered}$$
- **Customizable CSV Export Engine:**
  - Export filtered orders as RFC 4180 compliant CSV files.
  - Supports Summary Mode (1 row per order) and Itemized Mode (1 row per item).
  - Direct download in browser with sanitized numbers and formatted currency.

---

### 6. Advanced Indian Payment Gateway
- **Instant UPI & Dynamic QR Code:**
  - Real-time generated QR code with live 5-minute expiry countdown timer and exact payable amount (₹).
  - One-click scan simulation for GPay, PhonePe, Paytm, CRED, and BHIM.
  - Manual UPI ID input with quick handle chips (`@okhdfcbank`, `@ybl`, `@paytm`, `@upi`) and account verification indicator.
- **Credit & Debit Cards:**
  - Automatic network detection (Visa, Mastercard, RuPay, Amex).
  - 16-digit card formatting, expiry, CVV, and RBI-compliant tokenized checkout option.
- **Net Banking:**
  - Quick access chips for top Indian banks (*HDFC Bank, SBI, ICICI Bank, Axis Bank, Kotak Mahindra, PNB*) plus dropdown for 50+ commercial banks.
- **Cash on Delivery (COD):**
  - Doorstep Cash / QR option with delivery OTP verification details.
- **Security:** 256-bit SSL encryption and PCI-DSS Level 1 compliance indicators.

---

### 7. Platform Administration & Governance
- **Role-Based Access Control (RBAC):** Distinct permissions enforced server-side for `buyer`, `seller`, and `admin`.
- **User Governance:** Inspect all platform accounts, toggle account status (`active` / `suspended`), and reassign roles.
- **Product Moderation:** Approve or reject vendor submissions before publishing to storefront.
- **Global Order Oversight:** Inspect all global platform orders across vendors.

---

### 8. AI Shopping Assistant (चैटबॉट / सहायक)
- **Bilingual Conversations:** Natural chat responses in both **Hindi (हिंदी)** and **English**.
- **Live Order Tracking:** Inquiring about order IDs (e.g. `Track order ORD-88291`) pulls status, carrier stage, and delivery dates directly from the database.
- **Product Finding:** Recommends products based on price, category, and current deals.
- **Coupon Assistance:** Suggests active promo codes and answers return/refund policy questions.
- **Powered by Gemini:** Uses modern `@google/genai` TypeScript SDK with `gemini-3.8-flash`.

---

### 9. Dark & Light Theme System
- **1-Click Theme Switcher:** Sun (☀️) and Moon (🌙) toggle in the navigation header.
- **Persistent Preferences:** Remembers theme selection in `localStorage` and respects system preferences.
- **Cohesive UI:** All modals, cards, charts, inputs, and drawers adapt to dark mode seamlessly.

---

## ⚙️ Java Servlet & JDBC Backend Internals

### `HttpServlet` & `HttpSession` Architecture
The backend is architected in `server/servlets/HttpServlet.ts`:
- **`doGet`, `doPost`, `doPut`, `doDelete`** methods correspond to standard Java Servlet conventions.
- **`HttpSession`** provides session-scoped memory attributes via `session.getAttribute(key)` and `session.setAttribute(key, val)`.
- Client requests are linked to sessions via the standard `JSESSIONID` HTTP cookie.

### `DatabaseManager` & ACID Transactions
The database layer in `server/jdbc/DatabaseManager.ts` provides transactional safety:
```typescript
// Example: Transactional Order Placement & Stock Decrement
const conn = DatabaseManager.getInstance().getConnection();
try {
  conn.setAutoCommit(false); // Begin ACID Transaction

  // 1. Insert into orders table
  const orderStmt = conn.prepareStatement(
    'INSERT INTO orders (id, buyer_id, buyer_name, total, status, ...) VALUES (?, ?, ?, ?, ?, ...)'
  );
  orderStmt.setString(1, orderId);
  // ... parameter bindings
  orderStmt.executeUpdate();

  // 2. Decrement stock atomically
  const stockStmt = conn.prepareStatement(
    'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
  );
  stockStmt.setInt(1, quantity);
  stockStmt.setString(2, productId);
  stockStmt.setInt(3, quantity);
  const updatedRows = stockStmt.executeUpdate();

  if (updatedRows === 0) {
    throw new Error('Insufficient stock for product: ' + productId);
  }

  conn.commit(); // Commit transaction
} catch (error) {
  conn.rollback(); // Rollback on error
  throw error;
} finally {
  conn.setAutoCommit(true);
}
```

### Live JDBC Inspector Drawer
Clicking the **JDBC Inspector** button in the top bar opens the diagnostic drawer:
- **Live SQL Query Logs:** Shows exact parameterized queries, execution durations, and timestamps.
- **Active Transactions:** Displays ACID transaction states (`ACTIVE`, `COMMITTED`, `ROLLED_BACK`).
- **HTTP Sessions:** Lists active `JSESSIONID` instances and their stored attributes.
- **Filter Chain Audit:** Traces `LoggingFilter` and `RoleAuthorizationFilter` passes.
- **Interactive SQL Console:** Run direct SQL queries against the running database for live verification.

---

## 🗄️ Database Schema (DDL)

```sql
-- Users Table
CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  role VARCHAR(20) NOT NULL, -- 'buyer', 'seller', 'admin'
  phone VARCHAR(30),
  avatar TEXT,
  status VARCHAR(20) DEFAULT 'active',
  business_name VARCHAR(100),
  business_bio TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Products Table
CREATE TABLE products (
  id VARCHAR(50) PRIMARY KEY,
  seller_id VARCHAR(50) NOT NULL,
  seller_name VARCHAR(100) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  images TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2) NOT NULL,
  discount INT DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0.0,
  reviews_count INT DEFAULT 0,
  status VARCHAR(20) DEFAULT 'approved',
  specifications TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(id)
);

-- Orders Table
CREATE TABLE orders (
  id VARCHAR(50) PRIMARY KEY,
  buyer_id VARCHAR(50) NOT NULL,
  buyer_name VARCHAR(100) NOT NULL,
  buyer_email VARCHAR(120) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  shipping DECIMAL(10,2) NOT NULL,
  tax DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  status VARCHAR(30) NOT NULL,
  payment_method VARCHAR(30) NOT NULL,
  address_json TEXT NOT NULL,
  status_history_json TEXT NOT NULL,
  estimated_delivery VARCHAR(30),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id)
);

-- Order Items Table
CREATE TABLE order_items (
  id VARCHAR(50) PRIMARY KEY,
  order_id VARCHAR(50) NOT NULL,
  product_id VARCHAR(50) NOT NULL,
  seller_id VARCHAR(50) NOT NULL,
  name VARCHAR(200) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  image TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
```

---

## 🔌 REST API & Servlet Mapping

| Endpoint | Method | Handling Servlet | Description |
|---|---|---|---|
| `/api/products` | `GET` | `ProductServlet` | Query products with category, min/max price, search query, sorting, and pagination |
| `/api/products` | `POST` | `ProductServlet` | Create new product listing (Seller / Admin) |
| `/api/products/:id` | `PUT` | `ProductServlet` | Update existing product price, stock, or status |
| `/api/products/:id` | `DELETE` | `ProductServlet` | Remove product listing |
| `/api/orders` | `GET` | `OrderServlet` | Retrieve past orders filtered by buyer or seller role |
| `/api/orders` | `POST` | `OrderServlet` | Create order with ACID transactional stock decrement |
| `/api/orders/:id/status` | `PUT` | `OrderServlet` | Update shipment status (e.g. Shipped, Delivered) |
| `/api/auth/login` | `POST` | `AuthServlet` | Authenticate by email, assign session `JSESSIONID` |
| `/api/auth/register` | `POST` | `AuthServlet` | Register user account with custom role |
| `/api/auth/logout` | `POST` | `AuthServlet` | Invalidate active `HttpSession` |
| `/api/chat` | `POST` | `ChatServlet` | AI Shopping Assistant powered by Gemini 3.8 Flash |
| `/api/dev/diagnostics` | `GET` | `DevServlet` | Live JDBC metrics, execution logs, and transactions |
| `/api/dev/sql` | `POST` | `DevServlet` | Run custom SQL queries in live console |

---

## 📁 Codebase Structure

```
src/
├── components/
│   ├── buyer/
│   │   ├── ComparisonTray.tsx          # Floating bottom dock for side-by-side comparison
│   │   ├── ProductComparisonModal.tsx  # Side-by-side spec and feature comparison matrix
│   │   ├── PriceRangeFilter.tsx        # Dynamic dual-thumb price slider & budget chips
│   │   ├── SortDropdown.tsx            # Dropdown sorting (Price L-H, H-L, Newest, Rating)
│   │   ├── Storefront.tsx              # Main buyer catalog, search, and category tabs
│   │   ├── ProductCard.tsx             # Interactive product card with compare toggle
│   │   ├── ProductDetailModal.tsx      # High-res gallery, reviews, and specs
│   │   ├── CartDrawer.tsx              # Cart slide-over with coupon codes & subtotal
│   │   ├── CheckoutModal.tsx           # Indian payment gateway (UPI QR, Cards, COD)
│   │   ├── OrderHistoryModal.tsx       # Past orders list
│   │   ├── OrderTrackingModal.tsx      # Visual tracking timeline
│   │   └── WishlistModal.tsx           # Saved items manager
│   ├── seller/
│   │   ├── SellerDashboard.tsx         # Vendor portal with 6 tabs & overview
│   │   ├── SellerVisualDashboard.tsx   # Recharts sales trends, top products & conversion funnel
│   │   ├── SellerAnalytics.tsx         # Deep analytics & revenue distribution
│   │   └── ExportOrdersModal.tsx       # CSV order export dialog
│   ├── admin/
│   │   └── AdminDashboard.tsx          # User management, listing moderation & GMV stats
│   ├── dev/
│   │   └── JdbcInspectorDrawer.tsx     # Live SQL logs, transaction viewer & query console
│   └── chat/
│       └── ShoppingChatbot.tsx         # Bilingual Gemini AI assistant widget
├── context/
│   ├── AuthContext.tsx                 # Current user, active role, switchPersona
│   ├── CartContext.tsx                 # Cart state, item count, discounts
│   ├── ComparisonContext.tsx           # Selected items for comparison (max 3)
│   ├── ThemeContext.tsx                # Light / Dark mode management
│   └── ToastContext.tsx                # Floating status notifications
├── services/
│   └── api.ts                          # Client HTTP service connecting to Servlets
└── types/
    └── index.ts                        # TypeScript interfaces for Product, Order, User, etc.
```

---

## 👥 Demo Credentials & Personas

The application provides quick 1-click persona switchers in the top navigation bar, as well as email login:

| Role | Name | Email | Purpose |
|---|---|---|---|
| **Buyer** | Rahul Sharma | `rahul.buyer@example.com` | Browse products, apply coupons, place orders, compare products, track shipments |
| **Seller** | Rajesh Audio Innovations | `rajesh@audiohub.in` | Visual Recharts dashboard, manage inventory, update stock, process orders, export CSV |
| **Admin** | Admin Moderator | `sachinrituraj791@gmail.com` | User governance, suspend/activate accounts, platform oversight |

---

## 💻 Getting Started & Local Execution

### Prerequisites
- Node.js (v18+)
- npm

### Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start the Full-Stack application (Server on Port 3000)
npm run dev

# 3. Compile / Lint verification
npm run lint    # runs tsc --noEmit
npm run build   # runs vite build
```

The application will start at `http://localhost:3000` with the Java Servlet / JDBC backend handling `/api/*` and Vite handling the React frontend.

### 🌐 GitHub Pages Deployment (`Deployments ✓ github-pages`)
This repository includes a pre-built static bundle in `/docs` (with relative `./` asset paths, `404.html`, and `.nojekyll`) so GitHub Pages works immediately without requiring `.github/workflows` permissions:

1. Push your repository to GitHub (via **Save to GitHub** in AI Studio or `git push`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select **Branch:** `main` and **Folder:** `/docs`, then click **Save**.
5. GitHub automatically deploys `/docs` and adds the live **`Deployments → ✓ github-pages`** link in your repository sidebar.

To regenerate `/docs` after frontend changes:
```bash
npm run build:pages
```

---

## 🔍 Evaluator & Hackathon Guide

1. **Test Recharts Visual Seller Dashboard:**
   - Switch persona to **Seller** in the top black banner.
   - The default tab is **Visual Dashboard**.
   - Interact with the **Real-Time Sales Trends** (toggle Last 7/14/30 Days, toggle Revenue / Volume).
   - Inspect the **E-Commerce Conversion Funnel** showing step retention (44.2% CTR, 28.5% Cart Add, 68% Checkout Completion).
   - View the **Top-Performing Products Breakdown** (toggle By Revenue, By Units, By Conversion).
2. **Test Side-by-Side Comparison:**
   - Switch persona to **Buyer**.
   - Check the **Compare** box on up to 3 products (e.g., two headphones and a smartwatch).
   - Observe the floating comparison dock at the bottom of the screen.
   - Click **Compare Now (3)** to view the side-by-side spec matrix with Lowest Price & Highest Rated badges.
3. **Test Price Slider & Sorting:**
   - In the Storefront sidebar, slide the price range or click quick chips (e.g. *Under ₹1,000* or *₹1,000–₹5,000*).
   - Use the **Sort by** dropdown to sort by *Price: Low to High* or *Newest Arrivals*.
4. **Test Buyer Checkout & Payment:**
   - Add items to the cart and proceed to checkout.
   - Try coupon `WELCOME50` or `SAVE10`.
   - Test the dynamic UPI QR with 5-minute timer and simulate scanning.
5. **Inspect JDBC & Relational Layer:**
   - Click **JDBC Inspector** in the top header.
   - Observe live parameterized SQL queries, transaction logs, session tokens (`JSESSIONID`), and run custom queries in the SQL console.
