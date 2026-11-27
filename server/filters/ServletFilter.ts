import { HttpServletRequest, HttpServletResponse, DefaultHttpSession, sessionRegistry, HttpSession } from '../servlets/HttpServlet';

export interface FilterChain {
  doFilter(req: HttpServletRequest, res: HttpServletResponse): Promise<void>;
}

export interface ServletFilter {
  doFilter(req: HttpServletRequest, res: HttpServletResponse, chain: FilterChain): Promise<void>;
}

export interface FilterLogEntry {
  id: string;
  timestamp: string;
  filterName: string;
  method: string;
  uri: string;
  sessionId: string;
  role?: string;
  result: 'ALLOWED' | 'BLOCKED';
  message?: string;
}

export const filterAuditLogs: FilterLogEntry[] = [];

function recordFilterLog(filterName: string, req: HttpServletRequest, result: 'ALLOWED' | 'BLOCKED', message?: string) {
  const session = req.getSession();
  const user = session ? session.getAttribute('user') : null;
  filterAuditLogs.unshift({
    id: `fl_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
    filterName,
    method: req.getMethod(),
    uri: req.getRequestURI(),
    sessionId: session ? session.id : 'N/A',
    role: user ? user.role : 'GUEST',
    result,
    message,
  });
  if (filterAuditLogs.length > 100) {
    filterAuditLogs.pop();
  }
}

// 1. Session Filter: ensures JSESSIONID is present and mapped to HttpSession
export class SessionFilter implements ServletFilter {
  async doFilter(req: HttpServletRequest, res: HttpServletResponse, chain: FilterChain): Promise<void> {
    const rawReq = req.getRaw();
    const rawRes = res.getRaw();
    let sessionId = rawReq.cookies?.JSESSIONID || req.getHeader('X-JSESSIONID');

    if (!sessionId || !sessionRegistry.has(sessionId)) {
      sessionId = `JSESSIONID_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const newSession = new DefaultHttpSession(sessionId);
      sessionRegistry.set(sessionId, newSession);
      rawRes.cookie('JSESSIONID', sessionId, { httpOnly: true, sameSite: 'lax', path: '/' });
      res.setHeader('X-JSESSIONID', sessionId);
    }

    recordFilterLog('SessionFilter', req, 'ALLOWED', `Session active: ${sessionId}`);
    await chain.doFilter(req, res);
  }
}

// 2. Logging Filter
export class LoggingFilter implements ServletFilter {
  async doFilter(req: HttpServletRequest, res: HttpServletResponse, chain: FilterChain): Promise<void> {
    const start = performance.now();
    recordFilterLog('LoggingFilter', req, 'ALLOWED', `${req.getMethod()} ${req.getRequestURI()}`);
    await chain.doFilter(req, res);
    const duration = Math.round(performance.now() - start);
    if (!res.getRaw().headersSent) {
      res.setHeader('X-Response-Time-Ms', String(duration));
    }
  }
}

// 3. Role-Based Authorization Filter (RBAC)
export class RoleAuthorizationFilter implements ServletFilter {
  async doFilter(req: HttpServletRequest, res: HttpServletResponse, chain: FilterChain): Promise<void> {
    const uri = req.getRequestURI();
    const method = req.getMethod();
    const session = req.getSession();
    const currentUser = session ? session.getAttribute('user') : null;

    // Check Admin Routes
    if (uri.startsWith('/api/admin') || (uri.startsWith('/api/users') && method === 'DELETE')) {
      if (!currentUser) {
        recordFilterLog('RoleAuthorizationFilter', req, 'BLOCKED', 'Unauthenticated request to Admin endpoint');
        res.sendError(401, 'HTTP 401 Unauthorized: Admin session required');
        return;
      }
      if (currentUser.role !== 'admin') {
        recordFilterLog('RoleAuthorizationFilter', req, 'BLOCKED', `Forbidden: User ${currentUser.email} has role '${currentUser.role}', expected 'admin'`);
        res.sendError(403, 'HTTP 403 Forbidden: Admin privileges required');
        return;
      }
    }

    // Check Seller Protected Routes
    if (uri.startsWith('/api/seller') || (uri.startsWith('/api/products') && ['POST', 'DELETE'].includes(method))) {
      if (!currentUser) {
        recordFilterLog('RoleAuthorizationFilter', req, 'BLOCKED', 'Unauthenticated request to Seller endpoint');
        res.sendError(401, 'HTTP 401 Unauthorized: Seller session required');
        return;
      }
      if (currentUser.role !== 'seller' && currentUser.role !== 'admin') {
        recordFilterLog('RoleAuthorizationFilter', req, 'BLOCKED', `Forbidden: User ${currentUser.email} has role '${currentUser.role}', expected 'seller' or 'admin'`);
        res.sendError(403, 'HTTP 403 Forbidden: Seller privileges required');
        return;
      }
    }

    recordFilterLog('RoleAuthorizationFilter', req, 'ALLOWED', `Authorized access for role: ${currentUser ? currentUser.role : 'GUEST'}`);
    await chain.doFilter(req, res);
  }
}
