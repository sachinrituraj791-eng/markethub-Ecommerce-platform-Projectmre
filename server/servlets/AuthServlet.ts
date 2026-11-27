import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';

export class AuthServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const session = req.getSession();
    const currentUser = session.getAttribute('user');
    res.sendJson({
      authenticated: !!currentUser,
      user: currentUser || null,
      sessionId: session.id,
    });
  }

  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const session = req.getSession();
    const body = req.getBody();

    if (uri.endsWith('/login') || uri.endsWith('/switch-role')) {
      const email = body.email?.toLowerCase().trim();
      const targetRole = body.role; // allow quick demo role switch

      let stmt;
      if (email) {
        stmt = conn.prepareStatement('SELECT * FROM users WHERE LOWER(email) = ?');
        stmt.setString(1, email);
      } else if (targetRole) {
        stmt = conn.prepareStatement('SELECT * FROM users WHERE role = ? LIMIT 1');
        stmt.setString(1, targetRole);
      } else {
        res.sendError(400, 'Email or target role required for login');
        return;
      }

      const rows = stmt.executeQuery();
      if (rows.length === 0) {
        // If user doesn't exist yet, auto-register for demo convenience
        const newId = `user_${Date.now()}`;
        const name = body.name || (email ? email.split('@')[0] : 'MarketHub User');
        const role = targetRole || 'buyer';
        const insStmt = conn.prepareStatement(`
          INSERT INTO users (id, name, email, role, status, created_at)
          VALUES (?, ?, ?, ?, 'active', ?)
        `);
        insStmt.setString(1, newId);
        insStmt.setString(2, name);
        insStmt.setString(3, email || `${newId}@example.com`);
        insStmt.setString(4, role);
        insStmt.setString(5, new Date().toISOString());
        insStmt.executeUpdate();

        const createdRows = conn.prepareStatement('SELECT * FROM users WHERE id = ?');
        createdRows.setString(1, newId);
        const newUser = createdRows.executeQuery()[0];

        session.setAttribute('user', newUser);
        res.sendJson({ message: 'User registered and logged in', user: newUser, sessionId: session.id });
        return;
      }

      const user = rows[0];
      if (user.status === 'suspended') {
        res.sendError(403, 'Account is suspended. Please contact platform administration.');
        return;
      }

      // Store authenticated user in HttpSession
      session.setAttribute('user', user);
      res.sendJson({ message: 'Login successful', user, sessionId: session.id });
      return;
    }

    if (uri.endsWith('/register')) {
      const { name, email, role, phone, businessName } = body;
      if (!name || !email) {
        res.sendError(400, 'Name and email are required');
        return;
      }

      const checkStmt = conn.prepareStatement('SELECT id FROM users WHERE LOWER(email) = ?');
      checkStmt.setString(1, email.toLowerCase().trim());
      if (checkStmt.executeQuery().length > 0) {
        res.sendError(409, 'User with this email already exists');
        return;
      }

      const userId = `user_${Date.now()}`;
      const userRole = role === 'seller' || role === 'admin' ? role : 'buyer';
      const insStmt = conn.prepareStatement(`
        INSERT INTO users (id, name, email, role, phone, status, business_name, created_at)
        VALUES (?, ?, ?, ?, ?, 'active', ?, ?)
      `);
      insStmt.setString(1, userId);
      insStmt.setString(2, name);
      insStmt.setString(3, email.toLowerCase().trim());
      insStmt.setString(4, userRole);
      insStmt.setString(5, phone || null);
      insStmt.setString(6, businessName || null);
      insStmt.setString(7, new Date().toISOString());
      insStmt.executeUpdate();

      const fetchStmt = conn.prepareStatement('SELECT * FROM users WHERE id = ?');
      fetchStmt.setString(1, userId);
      const newUser = fetchStmt.executeQuery()[0];

      session.setAttribute('user', newUser);
      res.setStatus(201).sendJson({ message: 'Registration successful', user: newUser, sessionId: session.id });
      return;
    }

    if (uri.endsWith('/logout')) {
      session.invalidate();
      res.sendJson({ message: 'Session invalidated. Logged out.' });
      return;
    }

    res.sendError(404, 'Unknown auth endpoint');
  }
}
