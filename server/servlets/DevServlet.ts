import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager, sqlExecutionLogs, transactionLogs } from '../jdbc/DatabaseManager';
import { filterAuditLogs } from '../filters/ServletFilter';
import { sessionRegistry } from './HttpServlet';

export class DevServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();

    // Table counts summary
    const usersCount = conn.prepareStatement('SELECT COUNT(*) as count FROM users').executeQuery()[0]?.count || 0;
    const productsCount = conn.prepareStatement('SELECT COUNT(*) as count FROM products').executeQuery()[0]?.count || 0;
    const ordersCount = conn.prepareStatement('SELECT COUNT(*) as count FROM orders').executeQuery()[0]?.count || 0;
    const orderItemsCount = conn.prepareStatement('SELECT COUNT(*) as count FROM order_items').executeQuery()[0]?.count || 0;
    const reviewsCount = conn.prepareStatement('SELECT COUNT(*) as count FROM reviews').executeQuery()[0]?.count || 0;

    // Active session details
    const activeSessions = Array.from(sessionRegistry.entries()).map(([id, sess]) => ({
      id,
      createdAt: new Date(sess.createdAt).toLocaleTimeString(),
      lastAccessedTime: new Date(sess.lastAccessedTime).toLocaleTimeString(),
      user: sess.getAttribute('user') ? {
        name: sess.getAttribute('user').name,
        email: sess.getAttribute('user').email,
        role: sess.getAttribute('user').role,
      } : 'Anonymous / Guest',
    }));

    res.sendJson({
      status: 'UP',
      arch: 'Java Servlets + JDBC + MySQL-compatible Relational DB',
      counts: {
        users: usersCount,
        products: productsCount,
        orders: ordersCount,
        orderItems: orderItemsCount,
        reviews: reviewsCount,
      },
      activeSessions,
      recentSqlLogs: sqlExecutionLogs.slice(0, 30),
      recentTransactions: transactionLogs.slice(0, 15),
      recentFilterLogs: filterAuditLogs.slice(0, 30),
    });
  }

  // Live SQL Query Executor for judges
  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const body = req.getBody();
    const sql = body.sql?.trim();

    if (!sql) {
      res.sendError(400, 'SQL query is required');
      return;
    }

    const conn = DatabaseManager.getInstance().getConnection();
    try {
      const result = conn.executeRaw(sql);
      res.sendJson({
        success: true,
        query: sql,
        result,
      });
    } catch (err: any) {
      res.setStatus(400).sendJson({
        success: false,
        query: sql,
        error: err.message,
      });
    }
  }
}
