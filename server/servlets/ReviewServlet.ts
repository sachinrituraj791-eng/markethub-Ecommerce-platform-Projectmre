import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';

export class ReviewServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const productId = req.getParameter('productId');

    let sql = 'SELECT * FROM reviews WHERE 1=1';
    const params: string[] = [];

    if (productId) {
      sql += ' AND product_id = ?';
      params.push(productId);
    }
    sql += ' ORDER BY created_at DESC';

    const stmt = conn.prepareStatement(sql);
    for (let i = 0; i < params.length; i++) {
      stmt.setString(i + 1, params[i]);
    }

    const rows = stmt.executeQuery();
    res.sendJson(rows.map((r: any) => ({
      id: r.id,
      productId: r.product_id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name,
      rating: Number(r.rating),
      comment: r.comment,
      createdAt: r.created_at,
    })));
  }

  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const body = req.getBody();
    const session = req.getSession();
    const user = session.getAttribute('user');

    if (!body.productId || !body.rating || !body.comment) {
      res.sendError(400, 'productId, rating, and comment are required');
      return;
    }

    const reviewId = `rev_${Date.now()}`;
    const buyerId = body.buyerId || (user ? user.id : 'buyer_rahul');
    const buyerName = body.buyerName || (user ? user.name : 'Verified Buyer');
    const rating = Math.min(5, Math.max(1, Number(body.rating)));
    const now = new Date().toISOString();

    // 🔒 Transaction to insert review and recalculate product average rating
    conn.setAutoCommit(false);
    try {
      const insStmt = conn.prepareStatement(`
        INSERT INTO reviews (id, product_id, buyer_id, buyer_name, rating, comment, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      insStmt.setString(1, reviewId);
      insStmt.setString(2, body.productId);
      insStmt.setString(3, buyerId);
      insStmt.setString(4, buyerName);
      insStmt.setInt(5, rating);
      insStmt.setString(6, body.comment);
      insStmt.setString(7, now);
      insStmt.executeUpdate();

      // Recalculate average rating & review count for product
      const aggStmt = conn.prepareStatement(`
        SELECT AVG(rating) as avg_rating, COUNT(*) as rev_count
        FROM reviews WHERE product_id = ?
      `);
      aggStmt.setString(1, body.productId);
      const aggRes = aggStmt.executeQuery()[0];

      const avgRating = Number(aggRes?.avg_rating || rating).toFixed(1);
      const revCount = Number(aggRes?.rev_count || 1);

      const updProdStmt = conn.prepareStatement(`
        UPDATE products SET rating = ?, reviews_count = ? WHERE id = ?
      `);
      updProdStmt.setDouble(1, Number(avgRating));
      updProdStmt.setInt(2, revCount);
      updProdStmt.setString(3, body.productId);
      updProdStmt.executeUpdate();

      conn.commit();

      res.setStatus(201).sendJson({
        id: reviewId,
        productId: body.productId,
        buyerId,
        buyerName,
        rating,
        comment: body.comment,
        createdAt: now,
      });
    } catch (err: any) {
      conn.rollback();
      res.sendError(500, err.message);
    }
  }
}

export class NotificationServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const recipientId = req.getParameter('recipientId');

    let sql = 'SELECT * FROM notifications WHERE 1=1';
    const params: string[] = [];

    if (recipientId) {
      sql += ' AND (recipient_id = ? OR recipient_id = "all")';
      params.push(recipientId);
    }
    sql += ' ORDER BY created_at DESC LIMIT 50';

    const stmt = conn.prepareStatement(sql);
    for (let i = 0; i < params.length; i++) {
      stmt.setString(i + 1, params[i]);
    }

    const rows = stmt.executeQuery();
    res.sendJson(rows.map((r: any) => ({
      id: r.id,
      recipientId: r.recipient_id,
      title: r.title,
      message: r.message,
      type: r.type,
      read: Boolean(r.is_read),
      createdAt: r.created_at,
    })));
  }

  protected async doPut(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const notifId = parts[2];

    if (!notifId) {
      // Mark all as read for recipient if specified
      const recipientId = req.getParameter('recipientId');
      if (recipientId) {
        const stmt = conn.prepareStatement('UPDATE notifications SET is_read = 1 WHERE recipient_id = ?');
        stmt.setString(1, recipientId);
        stmt.executeUpdate();
        res.sendJson({ success: true, message: 'All notifications marked as read' });
        return;
      }
      res.sendError(400, 'Notification ID or recipientId required');
      return;
    }

    const stmt = conn.prepareStatement('UPDATE notifications SET is_read = 1 WHERE id = ?');
    stmt.setString(1, notifId);
    stmt.executeUpdate();
    res.sendJson({ success: true, id: notifId, read: true });
  }
}
