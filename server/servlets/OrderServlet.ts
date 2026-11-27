import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';

export class OrderServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);

    // Single order lookup (e.g. /api/orders/ORD-88291)
    if (parts.length === 3 && parts[1] === 'orders' && parts[2] !== 'status') {
      const orderId = parts[2];
      const order = this.fetchCompleteOrder(conn, orderId);
      if (!order) {
        res.sendError(404, `Order not found with ID: ${orderId}`);
        return;
      }
      res.sendJson(order);
      return;
    }

    const buyerId = req.getParameter('buyerId');
    const sellerId = req.getParameter('sellerId');
    const status = req.getParameter('status');

    let sql = 'SELECT * FROM orders WHERE 1=1';
    const params: string[] = [];

    if (buyerId) {
      sql += ' AND buyer_id = ?';
      params.push(buyerId);
    }

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC';

    const stmt = conn.prepareStatement(sql);
    for (let i = 0; i < params.length; i++) {
      stmt.setString(i + 1, params[i]);
    }

    const orderRows = stmt.executeQuery();
    let orders = orderRows.map((r: any) => this.assembleOrderFromRow(conn, r));

    // If sellerId is specified, filter orders that contain items from this seller
    if (sellerId) {
      orders = orders.filter((o: any) => o.sellerIds.includes(sellerId));
    }

    res.sendJson(orders);
  }

  // Transactional order creation with atomic stock decrement
  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const body = req.getBody();
    const session = req.getSession();
    const currentUser = session?.getAttribute('user');

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      res.sendError(400, 'Order must contain at least one item');
      return;
    }

    const orderId = body.id || `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const buyerId = body.buyerId || (currentUser ? currentUser.id : 'buyer_rahul');
    const buyerName = body.buyerName || (currentUser ? currentUser.name : 'Rahul Sharma');
    const buyerEmail = body.buyerEmail || (currentUser ? currentUser.email : 'rahul.buyer@example.com');
    const paymentMethod = body.paymentMethod || 'upi';
    const shippingAddress = body.shippingAddress || {
      id: 'addr_temp',
      fullName: buyerName,
      phone: '+91 99112 33445',
      street: '14th Cross, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
    };

    let subtotal = 0;
    const sellerIdSet = new Set<string>();

    // 🔒 ACID Transaction boundary
    conn.setAutoCommit(false);

    try {
      // 1. Verify inventory & decrement stock using PreparedStatement
      const checkStockStmt = conn.prepareStatement('SELECT id, name, stock, price, original_price, seller_id, seller_name, images FROM products WHERE id = ?');
      const updateStockStmt = conn.prepareStatement('UPDATE products SET stock = stock - ? WHERE id = ?');

      const validatedItems: any[] = [];

      for (const it of body.items) {
        checkStockStmt.setString(1, it.productId);
        const prodRows = checkStockStmt.executeQuery();
        if (prodRows.length === 0) {
          throw new Error(`Product not found with ID: ${it.productId}`);
        }
        const prod = prodRows[0];
        const requestedQty = Number(it.quantity || 1);

        if (prod.stock < requestedQty) {
          throw new Error(`Insufficient stock for "${prod.name}". Available: ${prod.stock}, Requested: ${requestedQty}`);
        }

        // Decrement stock in database atomically
        updateStockStmt.setInt(1, requestedQty);
        updateStockStmt.setString(2, it.productId);
        updateStockStmt.executeUpdate();

        sellerIdSet.add(prod.seller_id);
        const itemPrice = Number(prod.price);
        subtotal += itemPrice * requestedQty;

        let imgUrl = it.image;
        if (!imgUrl) {
          try {
            imgUrl = JSON.parse(prod.images)[0];
          } catch {
            imgUrl = prod.images;
          }
        }

        validatedItems.push({
          productId: prod.id,
          name: prod.name,
          price: itemPrice,
          originalPrice: Number(prod.original_price),
          quantity: requestedQty,
          image: imgUrl,
          sellerId: prod.seller_id,
          sellerName: prod.seller_name,
        });
      }

      const discount = Number(body.discount || 0);
      const shipping = subtotal > 1500 ? 0 : 99;
      const tax = Math.round(subtotal * 0.05); // 5% GST
      const total = Math.max(0, subtotal + shipping + tax - discount);
      const now = new Date().toISOString();
      const estDays = 4;
      const estDate = new Date(Date.now() + estDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const initialHistory = [
        { status: 'placed', timestamp: now, note: `Order placed via ${paymentMethod.toUpperCase()}` },
      ];

      // 2. Insert into orders table
      const insertOrderStmt = conn.prepareStatement(`
        INSERT INTO orders (
          id, buyer_id, buyer_name, buyer_email, subtotal, shipping, tax,
          discount, total, status, payment_method, address_json, status_history_json,
          estimated_delivery, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insertOrderStmt.setString(1, orderId);
      insertOrderStmt.setString(2, buyerId);
      insertOrderStmt.setString(3, buyerName);
      insertOrderStmt.setString(4, buyerEmail);
      insertOrderStmt.setDouble(5, subtotal);
      insertOrderStmt.setDouble(6, shipping);
      insertOrderStmt.setDouble(7, tax);
      insertOrderStmt.setDouble(8, discount);
      insertOrderStmt.setDouble(9, total);
      insertOrderStmt.setString(10, 'placed');
      insertOrderStmt.setString(11, paymentMethod);
      insertOrderStmt.setString(12, JSON.stringify(shippingAddress));
      insertOrderStmt.setString(13, JSON.stringify(initialHistory));
      insertOrderStmt.setString(14, estDate);
      insertOrderStmt.setString(15, now);
      insertOrderStmt.executeUpdate();

      // 3. Insert order items into normalized relational order_items table
      const insertItemStmt = conn.prepareStatement(`
        INSERT INTO order_items (
          id, order_id, product_id, name, price, original_price, quantity, image, seller_id, seller_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (let idx = 0; idx < validatedItems.length; idx++) {
        const item = validatedItems[idx];
        insertItemStmt.setString(1, `oi_${orderId}_${idx + 1}`);
        insertItemStmt.setString(2, orderId);
        insertItemStmt.setString(3, item.productId);
        insertItemStmt.setString(4, item.name);
        insertItemStmt.setDouble(5, item.price);
        insertItemStmt.setDouble(6, item.originalPrice);
        insertItemStmt.setInt(7, item.quantity);
        insertItemStmt.setString(8, item.image);
        insertItemStmt.setString(9, item.sellerId);
        insertItemStmt.setString(10, item.sellerName);
        insertItemStmt.executeUpdate();
      }

      // 4. Create Notifications for Buyer and Sellers
      const notifStmt = conn.prepareStatement(`
        INSERT INTO notifications (id, recipient_id, title, message, type, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, 0, ?)
      `);

      // Buyer notification
      notifStmt.setString(1, `notif_${Date.now()}_1`);
      notifStmt.setString(2, buyerId);
      notifStmt.setString(3, 'Order Placed Successfully! 🎉');
      notifStmt.setString(4, `Your order #${orderId} for ₹${total.toLocaleString('en-IN')} has been confirmed.`);
      notifStmt.setString(5, 'order');
      notifStmt.setString(6, now);
      notifStmt.executeUpdate();

      // Notification for each vendor
      let notifIdx = 2;
      for (const sId of sellerIdSet) {
        notifStmt.setString(1, `notif_${Date.now()}_${notifIdx++}`);
        notifStmt.setString(2, sId);
        notifStmt.setString(3, 'New Order Received! 📦');
        notifStmt.setString(4, `New order #${orderId} with items awaiting dispatch.`);
        notifStmt.setString(5, 'order');
        notifStmt.setString(6, now);
        notifStmt.executeUpdate();
      }

      // 5. Commit JDBC Transaction
      conn.commit();

      const createdOrder = this.fetchCompleteOrder(conn, orderId);
      res.setStatus(201).sendJson(createdOrder);
    } catch (err: any) {
      // ⚠️ Rollback on any failure
      conn.rollback();
      console.error('Order transaction rolled back:', err.message);
      res.sendError(400, `Transaction failed: ${err.message}`);
    }
  }

  // Update order status throughout tracking pipeline
  protected async doPut(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const orderId = parts[2];
    const body = req.getBody();

    if (!orderId) {
      res.sendError(400, 'Order ID missing');
      return;
    }

    const order = this.fetchCompleteOrder(conn, orderId);
    if (!order) {
      res.sendError(404, 'Order not found');
      return;
    }

    const newStatus = body.status;
    if (!newStatus) {
      res.sendError(400, 'New status required');
      return;
    }

    const note = body.note || `Status updated to ${newStatus.toUpperCase()}`;
    const history = [...order.statusHistory, { status: newStatus, timestamp: new Date().toISOString(), note }];

    // Restock items atomically if cancelling
    if (newStatus === 'cancelled' && order.status !== 'cancelled') {
      const restockStmt = conn.prepareStatement('UPDATE products SET stock = stock + ? WHERE id = ?');
      for (const item of order.items) {
        restockStmt.setInt(1, item.quantity);
        restockStmt.setString(2, item.productId);
        restockStmt.executeUpdate();
      }
    }

    const stmt = conn.prepareStatement(`
      UPDATE orders
      SET status = ?, status_history_json = ?
      WHERE id = ?
    `);

    stmt.setString(1, newStatus);
    stmt.setString(2, JSON.stringify(history));
    stmt.setString(3, orderId);
    stmt.executeUpdate();

    // Notify buyer of status update
    const notifStmt = conn.prepareStatement(`
      INSERT INTO notifications (id, recipient_id, title, message, type, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `);
    notifStmt.setString(1, `notif_${Date.now()}`);
    notifStmt.setString(2, order.buyerId);
    notifStmt.setString(3, `Order #${orderId} Update: ${newStatus.replace(/_/g, ' ').toUpperCase()}`);
    notifStmt.setString(4, note);
    notifStmt.setString(5, 'order');
    notifStmt.setString(6, new Date().toISOString());
    notifStmt.executeUpdate();

    const updated = this.fetchCompleteOrder(conn, orderId);
    res.sendJson(updated);
  }

  private fetchCompleteOrder(conn: any, orderId: string): any {
    const stmt = conn.prepareStatement('SELECT * FROM orders WHERE id = ?');
    stmt.setString(1, orderId);
    const rows = stmt.executeQuery();
    if (rows.length === 0) return null;
    return this.assembleOrderFromRow(conn, rows[0]);
  }

  private assembleOrderFromRow(conn: any, row: any): any {
    const itemStmt = conn.prepareStatement('SELECT * FROM order_items WHERE order_id = ?');
    itemStmt.setString(1, row.id);
    const itemRows = itemStmt.executeQuery();

    const items = itemRows.map((it: any) => ({
      productId: it.product_id,
      name: it.name,
      price: Number(it.price),
      originalPrice: Number(it.original_price),
      quantity: Number(it.quantity),
      image: it.image,
      sellerId: it.seller_id,
      sellerName: it.seller_name,
    }));

    const sellerIds = Array.from(new Set(items.map((i: any) => i.sellerId)));

    let shippingAddress = {};
    try {
      shippingAddress = JSON.parse(row.address_json || '{}');
    } catch {}

    let statusHistory = [];
    try {
      statusHistory = JSON.parse(row.status_history_json || '[]');
    } catch {}

    const cancelEntry = statusHistory.find((h: any) => h.status === 'cancelled');
    const isCancelled = row.status === 'cancelled';

    return {
      id: row.id,
      buyerId: row.buyer_id,
      buyerName: row.buyer_name,
      buyerEmail: row.buyer_email,
      sellerIds,
      items,
      shippingAddress,
      paymentMethod: row.payment_method,
      subtotal: Number(row.subtotal),
      shipping: Number(row.shipping),
      tax: Number(row.tax),
      discount: Number(row.discount),
      total: Number(row.total),
      status: row.status,
      createdAt: row.created_at,
      estimatedDelivery: row.estimated_delivery,
      deliverySlot: '2:00 PM - 6:00 PM',
      carrierName: 'BlueDart Express',
      trackingNumber: `BD${row.id.replace(/\D/g, '') || '892401'}IN`,
      deliveryGuaranteed: !isCancelled,
      cancellationReason: cancelEntry?.note || (isCancelled ? 'Order cancelled by buyer' : undefined),
      cancelledAt: cancelEntry?.timestamp,
      refundStatus: isCancelled ? 'processed' : 'na',
      statusHistory,
    };
  }
}
