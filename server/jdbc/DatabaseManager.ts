import initSqlJs, { Database } from 'sql.js';
import { INITIAL_USERS, INITIAL_PRODUCTS, INITIAL_ORDERS, INITIAL_REVIEWS, INITIAL_NOTIFICATIONS } from '../../src/data/mockData';

export interface SqlLogEntry {
  id: string;
  timestamp: string;
  sql: string;
  params: any[];
  durationMs: number;
  transactionId?: string;
  type: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'TRANSACTION' | 'DDL';
}

export interface TransactionLogEntry {
  transactionId: string;
  startedAt: string;
  status: 'COMMITTED' | 'ROLLED_BACK' | 'IN_PROGRESS';
  operations: string[];
  durationMs?: number;
}

// In-memory logs for the live Judge JDBC Inspector
export const sqlExecutionLogs: SqlLogEntry[] = [];
export const transactionLogs: TransactionLogEntry[] = [];

function recordSqlLog(sql: string, params: any[] = [], durationMs: number = 1, transactionId?: string) {
  const upper = sql.trim().toUpperCase();
  let type: SqlLogEntry['type'] = 'SELECT';
  if (upper.startsWith('INSERT')) type = 'INSERT';
  else if (upper.startsWith('UPDATE')) type = 'UPDATE';
  else if (upper.startsWith('DELETE')) type = 'DELETE';
  else if (upper.startsWith('CREATE') || upper.startsWith('DROP') || upper.startsWith('ALTER')) type = 'DDL';
  else if (upper.startsWith('BEGIN') || upper.startsWith('COMMIT') || upper.startsWith('ROLLBACK')) type = 'TRANSACTION';

  sqlExecutionLogs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }) + '.' + String(Date.now() % 1000).padStart(3, '0'),
    sql,
    params,
    durationMs,
    transactionId,
    type,
  });

  if (sqlExecutionLogs.length > 200) {
    sqlExecutionLogs.pop();
  }
}

// JDBC PreparedStatement representation
export class PreparedStatement {
  private sql: string;
  private params: any[] = [];
  private db: Database;
  private currentTxId?: string;

  constructor(db: Database, sql: string, currentTxId?: string) {
    this.db = db;
    this.sql = sql;
    this.currentTxId = currentTxId;
  }

  setString(index: number, value: string | null | undefined): void {
    this.params[index - 1] = value === undefined ? null : value;
  }

  setInt(index: number, value: number | null | undefined): void {
    this.params[index - 1] = value === undefined ? null : Math.round(Number(value));
  }

  setDouble(index: number, value: number | null | undefined): void {
    this.params[index - 1] = value === undefined ? null : Number(value);
  }

  setBoolean(index: number, value: boolean | null | undefined): void {
    this.params[index - 1] = value ? 1 : 0;
  }

  setObject(index: number, value: any): void {
    this.params[index - 1] = value === undefined ? null : value;
  }

  executeQuery(): any[] {
    const start = performance.now();
    try {
      const stmt = this.db.prepare(this.sql);
      stmt.bind(this.params);
      const results: any[] = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      const duration = Math.round(performance.now() - start);
      recordSqlLog(this.sql, this.params, duration, this.currentTxId);
      return results;
    } catch (err: any) {
      console.error('JDBC PreparedStatement executeQuery error:', err.message, 'SQL:', this.sql, 'Params:', this.params);
      throw err;
    }
  }

  executeUpdate(): number {
    const start = performance.now();
    try {
      this.db.run(this.sql, this.params);
      const duration = Math.round(performance.now() - start);
      recordSqlLog(this.sql, this.params, duration, this.currentTxId);
      const rows = this.db.getRowsModified();
      return rows;
    } catch (err: any) {
      console.error('JDBC PreparedStatement executeUpdate error:', err.message, 'SQL:', this.sql, 'Params:', this.params);
      throw err;
    }
  }
}

// JDBC Connection representation with ACID transaction support
export class Connection {
  private db: Database;
  private autoCommit: boolean = true;
  private currentTxId?: string;
  private txOps: string[] = [];
  private txStartTime: number = 0;

  constructor(db: Database) {
    this.db = db;
  }

  setAutoCommit(autoCommit: boolean): void {
    this.autoCommit = autoCommit;
    if (!autoCommit) {
      this.currentTxId = `TX_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`;
      this.txStartTime = performance.now();
      this.txOps = [];
      this.db.run('BEGIN TRANSACTION;');
      recordSqlLog('BEGIN TRANSACTION;', [], 0, this.currentTxId);
      transactionLogs.unshift({
        transactionId: this.currentTxId,
        startedAt: new Date().toLocaleTimeString(),
        status: 'IN_PROGRESS',
        operations: ['BEGIN TRANSACTION;'],
      });
    }
  }

  getAutoCommit(): boolean {
    return this.autoCommit;
  }

  prepareStatement(sql: string): PreparedStatement {
    if (!this.autoCommit && this.currentTxId) {
      this.txOps.push(sql);
    }
    return new PreparedStatement(this.db, sql, this.currentTxId);
  }

  commit(): void {
    if (!this.autoCommit && this.currentTxId) {
      this.db.run('COMMIT;');
      const duration = Math.round(performance.now() - this.txStartTime);
      recordSqlLog('COMMIT;', [], duration, this.currentTxId);
      const log = transactionLogs.find(t => t.transactionId === this.currentTxId);
      if (log) {
        log.status = 'COMMITTED';
        log.durationMs = duration;
        log.operations = [...this.txOps, 'COMMIT;'];
      }
      this.currentTxId = undefined;
      this.autoCommit = true;
    }
  }

  rollback(): void {
    if (!this.autoCommit && this.currentTxId) {
      this.db.run('ROLLBACK;');
      const duration = Math.round(performance.now() - this.txStartTime);
      recordSqlLog('ROLLBACK;', [], duration, this.currentTxId);
      const log = transactionLogs.find(t => t.transactionId === this.currentTxId);
      if (log) {
        log.status = 'ROLLED_BACK';
        log.durationMs = duration;
        log.operations = [...this.txOps, 'ROLLBACK;'];
      }
      this.currentTxId = undefined;
      this.autoCommit = true;
    }
  }

  close(): void {
    if (!this.autoCommit && this.currentTxId) {
      this.rollback();
    }
  }

  executeRaw(sql: string): { columns: string[]; values: any[][] }[] {
    const start = performance.now();
    const res = this.db.exec(sql);
    recordSqlLog(sql, [], Math.round(performance.now() - start), this.currentTxId);
    return res;
  }
}

// Database Manager Singleton
export class DatabaseManager {
  private static instance: DatabaseManager;
  private db: Database | null = null;
  private initialized: boolean = false;

  private constructor() {}

  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager();
    }
    return DatabaseManager.instance;
  }

  async initialize(): Promise<void> {
    if (this.initialized && this.db) return;

    const SQL = await initSqlJs();
    this.db = new SQL.Database();

    // Create relational MySQL / SQL standard schema
    this.createTables();
    this.seedInitialData();
    this.initialized = true;
    console.log('✅ JDBC / MySQL-compatible SQL database initialized successfully.');
  }

  getConnection(): Connection {
    if (!this.db) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return new Connection(this.db);
  }

  private createTables(): void {
    if (!this.db) return;

    const ddl = `
      -- Users Table
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(120) UNIQUE NOT NULL,
        role VARCHAR(20) NOT NULL,
        phone VARCHAR(30),
        avatar TEXT,
        status VARCHAR(20) DEFAULT 'active',
        business_name VARCHAR(100),
        business_bio TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Products Table
      CREATE TABLE IF NOT EXISTS products (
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
        featured INT DEFAULT 0,
        trending INT DEFAULT 0,
        best_seller INT DEFAULT 0,
        flash_deal INT DEFAULT 0,
        specifications TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (seller_id) REFERENCES users(id)
      );

      -- Orders Table
      CREATE TABLE IF NOT EXISTS orders (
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

      -- Order Items Table (Relational normalization)
      CREATE TABLE IF NOT EXISTS order_items (
        id VARCHAR(50) PRIMARY KEY,
        order_id VARCHAR(50) NOT NULL,
        product_id VARCHAR(50) NOT NULL,
        name VARCHAR(200) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        original_price DECIMAL(10,2) NOT NULL,
        quantity INT NOT NULL,
        image TEXT,
        seller_id VARCHAR(50) NOT NULL,
        seller_name VARCHAR(100) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      -- Reviews Table
      CREATE TABLE IF NOT EXISTS reviews (
        id VARCHAR(50) PRIMARY KEY,
        product_id VARCHAR(50) NOT NULL,
        buyer_id VARCHAR(50) NOT NULL,
        buyer_name VARCHAR(100) NOT NULL,
        rating INT NOT NULL,
        comment TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id),
        FOREIGN KEY (buyer_id) REFERENCES users(id)
      );

      -- Notifications Table
      CREATE TABLE IF NOT EXISTS notifications (
        id VARCHAR(50) PRIMARY KEY,
        recipient_id VARCHAR(50) NOT NULL,
        title VARCHAR(150) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) NOT NULL,
        is_read INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Categories Table
      CREATE TABLE IF NOT EXISTS categories (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        icon VARCHAR(50),
        description TEXT
      );
    `;

    this.db.run(ddl);
    recordSqlLog('-- DDL Schema Execution: Created users, products, orders, order_items, reviews, notifications, categories tables', [], 2);
  }

  private seedInitialData(): void {
    if (!this.db) return;
    const conn = this.getConnection();

    try {
      // Seed Users
      const userStmt = conn.prepareStatement(`
        INSERT INTO users (id, name, email, role, phone, avatar, status, business_name, business_bio, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const u of INITIAL_USERS) {
        userStmt.setString(1, u.id);
        userStmt.setString(2, u.name);
        userStmt.setString(3, u.email);
        userStmt.setString(4, u.role);
        userStmt.setString(5, u.phone || null);
        userStmt.setString(6, u.avatar || null);
        userStmt.setString(7, u.status);
        userStmt.setString(8, u.businessName || null);
        userStmt.setString(9, u.businessBio || null);
        userStmt.setString(10, u.createdAt);
        userStmt.executeUpdate();
      }

      // Seed Products
      const prodStmt = conn.prepareStatement(`
        INSERT INTO products (
          id, seller_id, seller_name, name, description, category, images,
          price, original_price, discount, stock, rating, reviews_count,
          status, featured, trending, best_seller, flash_deal, specifications, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of INITIAL_PRODUCTS) {
        prodStmt.setString(1, p.id);
        prodStmt.setString(2, p.sellerId);
        prodStmt.setString(3, p.sellerName);
        prodStmt.setString(4, p.name);
        prodStmt.setString(5, p.description);
        prodStmt.setString(6, p.category);
        prodStmt.setString(7, JSON.stringify(p.images));
        prodStmt.setDouble(8, p.price);
        prodStmt.setDouble(9, p.originalPrice);
        prodStmt.setInt(10, p.discount);
        prodStmt.setInt(11, p.stock);
        prodStmt.setDouble(12, p.rating);
        prodStmt.setInt(13, p.reviewsCount);
        prodStmt.setString(14, p.status);
        prodStmt.setInt(15, p.featured ? 1 : 0);
        prodStmt.setInt(16, p.trending ? 1 : 0);
        prodStmt.setInt(17, p.bestSeller ? 1 : 0);
        prodStmt.setInt(18, p.flashDeal ? 1 : 0);
        prodStmt.setString(19, JSON.stringify(p.specifications || {}));
        prodStmt.setString(20, p.createdAt);
        prodStmt.executeUpdate();
      }

      // Seed Orders and Order Items
      const orderStmt = conn.prepareStatement(`
        INSERT INTO orders (
          id, buyer_id, buyer_name, buyer_email, subtotal, shipping, tax,
          discount, total, status, payment_method, address_json, status_history_json,
          estimated_delivery, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const orderItemStmt = conn.prepareStatement(`
        INSERT INTO order_items (
          id, order_id, product_id, name, price, original_price, quantity, image, seller_id, seller_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const o of INITIAL_ORDERS) {
        orderStmt.setString(1, o.id);
        orderStmt.setString(2, o.buyerId);
        orderStmt.setString(3, o.buyerName);
        orderStmt.setString(4, o.buyerEmail);
        orderStmt.setDouble(5, o.subtotal);
        orderStmt.setDouble(6, o.shipping);
        orderStmt.setDouble(7, o.tax);
        orderStmt.setDouble(8, o.discount);
        orderStmt.setDouble(9, o.total);
        orderStmt.setString(10, o.status);
        orderStmt.setString(11, o.paymentMethod);
        orderStmt.setString(12, JSON.stringify(o.shippingAddress));
        orderStmt.setString(13, JSON.stringify(o.statusHistory));
        orderStmt.setString(14, o.estimatedDelivery);
        orderStmt.setString(15, o.createdAt);
        orderStmt.executeUpdate();

        for (let idx = 0; idx < o.items.length; idx++) {
          const item = o.items[idx];
          orderItemStmt.setString(1, `oi_${o.id}_${idx + 1}`);
          orderItemStmt.setString(2, o.id);
          orderItemStmt.setString(3, item.productId);
          orderItemStmt.setString(4, item.name);
          orderItemStmt.setDouble(5, item.price);
          orderItemStmt.setDouble(6, item.originalPrice);
          orderItemStmt.setInt(7, item.quantity);
          orderItemStmt.setString(8, item.image);
          orderItemStmt.setString(9, item.sellerId);
          orderItemStmt.setString(10, item.sellerName);
          orderItemStmt.executeUpdate();
        }
      }

      // Seed Reviews
      const revStmt = conn.prepareStatement(`
        INSERT INTO reviews (id, product_id, buyer_id, buyer_name, rating, comment, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const r of INITIAL_REVIEWS) {
        revStmt.setString(1, r.id);
        revStmt.setString(2, r.productId);
        revStmt.setString(3, r.buyerId);
        revStmt.setString(4, r.buyerName);
        revStmt.setInt(5, r.rating);
        revStmt.setString(6, r.comment);
        revStmt.setString(7, r.createdAt);
        revStmt.executeUpdate();
      }

      // Seed Notifications
      const notifStmt = conn.prepareStatement(`
        INSERT INTO notifications (id, recipient_id, title, message, type, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const n of INITIAL_NOTIFICATIONS) {
        notifStmt.setString(1, n.id);
        notifStmt.setString(2, n.recipientId);
        notifStmt.setString(3, n.title);
        notifStmt.setString(4, n.message);
        notifStmt.setString(5, n.type);
        notifStmt.setInt(6, n.read ? 1 : 0);
        notifStmt.setString(7, n.createdAt);
        notifStmt.executeUpdate();
      }

      console.log('✅ Prepopulated JDBC tables with realistic multi-vendor data.');
    } catch (e: any) {
      console.error('Error seeding relational data:', e);
    }
  }
}
