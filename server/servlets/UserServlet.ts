import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';

export class UserServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const role = req.getParameter('role');
    const status = req.getParameter('status');

    let sql = 'SELECT id, name, email, role, phone, avatar, status, business_name, business_bio, created_at FROM users WHERE 1=1';
    const params: string[] = [];

    if (role) {
      sql += ' AND role = ?';
      params.push(role);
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

    const rows = stmt.executeQuery();
    res.sendJson(rows);
  }

  protected async doPut(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const userId = parts[2];
    const body = req.getBody();

    if (!userId) {
      res.sendError(400, 'User ID missing in URI');
      return;
    }

    const checkStmt = conn.prepareStatement('SELECT * FROM users WHERE id = ?');
    checkStmt.setString(1, userId);
    const existing = checkStmt.executeQuery()[0];
    if (!existing) {
      res.sendError(404, 'User not found');
      return;
    }

    const name = body.name !== undefined ? body.name : existing.name;
    const role = body.role !== undefined ? body.role : existing.role;
    const status = body.status !== undefined ? body.status : existing.status;
    const phone = body.phone !== undefined ? body.phone : existing.phone;
    const businessName = body.businessName !== undefined ? body.businessName : existing.business_name;

    const updateStmt = conn.prepareStatement(`
      UPDATE users
      SET name = ?, role = ?, status = ?, phone = ?, business_name = ?
      WHERE id = ?
    `);
    updateStmt.setString(1, name);
    updateStmt.setString(2, role);
    updateStmt.setString(3, status);
    updateStmt.setString(4, phone || null);
    updateStmt.setString(5, businessName || null);
    updateStmt.setString(6, userId);
    updateStmt.executeUpdate();

    const fetchStmt = conn.prepareStatement('SELECT * FROM users WHERE id = ?');
    fetchStmt.setString(1, userId);
    res.sendJson(fetchStmt.executeQuery()[0]);
  }

  protected async doDelete(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const userId = parts[2];

    if (!userId) {
      res.sendError(400, 'User ID missing in URI');
      return;
    }

    const delStmt = conn.prepareStatement('DELETE FROM users WHERE id = ?');
    delStmt.setString(1, userId);
    const count = delStmt.executeUpdate();

    if (count === 0) {
      res.sendError(404, 'User not found');
      return;
    }

    res.sendJson({ success: true, message: `User ${userId} deleted` });
  }
}
