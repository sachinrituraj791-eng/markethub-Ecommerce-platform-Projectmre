import express, { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { DatabaseManager } from './server/jdbc/DatabaseManager';
import { HttpServlet, HttpServletRequest, HttpServletResponse, sessionRegistry, DefaultHttpSession } from './server/servlets/HttpServlet';
import { LoggingFilter, SessionFilter, RoleAuthorizationFilter, FilterChain } from './server/filters/ServletFilter';
import { ProductServlet } from './server/servlets/ProductServlet';
import { OrderServlet } from './server/servlets/OrderServlet';
import { AuthServlet } from './server/servlets/AuthServlet';
import { UserServlet } from './server/servlets/UserServlet';
import { ReviewServlet, NotificationServlet } from './server/servlets/ReviewServlet';
import { DevServlet } from './server/servlets/DevServlet';
import { ChatServlet } from './server/servlets/ChatServlet';
import { PriceComparisonServlet } from './server/servlets/PriceComparisonServlet';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Dev server must run on port 3000 as mandated by AI Studio runtime
  const PORT = 3000;

  // Standard middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Initialize relational JDBC MySQL-compatible database
  await DatabaseManager.getInstance().initialize();

  // Instantiate Filter Chain
  const loggingFilter = new LoggingFilter();
  const sessionFilter = new SessionFilter();
  const roleFilter = new RoleAuthorizationFilter();

  // Instantiate Servlets
  const productServlet = new ProductServlet();
  const orderServlet = new OrderServlet();
  const authServlet = new AuthServlet();
  const userServlet = new UserServlet();
  const reviewServlet = new ReviewServlet();
  const notificationServlet = new NotificationServlet();
  const devServlet = new DevServlet();
  const chatServlet = new ChatServlet();
  const priceComparisonServlet = new PriceComparisonServlet();

  // Helper to execute request through the Servlet & Filter architecture
  const dispatchToServlet = (servlet: HttpServlet) => {
    return async (req: Request, res: Response) => {
      // Find or create session
      let sessionId = req.cookies?.JSESSIONID || (req.headers['x-jsessionid'] as string);
      let session = sessionId ? sessionRegistry.get(sessionId) : undefined;
      if (!session) {
        sessionId = `JSESSIONID_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        session = new DefaultHttpSession(sessionId);
        sessionRegistry.set(sessionId, session);
        res.cookie('JSESSIONID', sessionId, { httpOnly: true, sameSite: 'lax', path: '/' });
      }

      const servletReq = new HttpServletRequest(req, session);
      const servletRes = new HttpServletResponse(res);

      // Build Filter Chain
      const chain: FilterChain = {
        async doFilter(currentReq, currentRes) {
          await servlet.service(currentReq, currentRes);
        },
      };

      const chainWithRole: FilterChain = {
        async doFilter(currentReq, currentRes) {
          await roleFilter.doFilter(currentReq, currentRes, chain);
        },
      };

      const chainWithSession: FilterChain = {
        async doFilter(currentReq, currentRes) {
          await sessionFilter.doFilter(currentReq, currentRes, chainWithRole);
        },
      };

      await loggingFilter.doFilter(servletReq, servletRes, chainWithSession);
    };
  };

  // Mount API Endpoints mapped to Servlets
  app.all('/api/products*', dispatchToServlet(productServlet));
  app.all('/api/orders*', dispatchToServlet(orderServlet));
  app.all('/api/auth*', dispatchToServlet(authServlet));
  app.all('/api/users*', dispatchToServlet(userServlet));
  app.all('/api/admin/users*', dispatchToServlet(userServlet));
  app.all('/api/reviews*', dispatchToServlet(reviewServlet));
  app.all('/api/notifications*', dispatchToServlet(notificationServlet));
  app.all('/api/chat*', dispatchToServlet(chatServlet));
  app.all('/api/gemini/price-comparison*', dispatchToServlet(priceComparisonServlet));
  app.all('/api/price-comparison*', dispatchToServlet(priceComparisonServlet));
  app.all('/api/dev*', dispatchToServlet(devServlet));

  // Amazon.in REST API Proxy Endpoint
  app.get('/api/amazon/products', (req, res) => {
    const conn = DatabaseManager.getInstance().getConnection();
    const q = req.query.q ? String(req.query.q).toLowerCase() : '';
    const category = req.query.category ? String(req.query.category) : '';
    let sql = 'SELECT * FROM products WHERE status = "approved"';
    const params: string[] = [];
    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (q) {
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
    sql += ' LIMIT 60';
    const stmt = conn.prepareStatement(sql);
    for (let i = 0; i < params.length; i++) stmt.setString(i + 1, params[i]);
    const rows = stmt.executeQuery();
    const amazonItems = rows.map((r: any) => {
      let specs: any = {};
      try { specs = JSON.parse(r.specifications || '{}'); } catch {}
      let imgs: string[] = [];
      try { imgs = JSON.parse(r.images || '[]'); } catch { imgs = [r.images]; }
      return {
        asin: specs['Amazon ASIN'] || `B0${r.id.toUpperCase()}`,
        title: r.name,
        brand: specs['Brand'] || r.seller_name,
        price: { current_price: Number(r.price), original_price: Number(r.original_price), currency: 'INR', symbol: '₹' },
        rating: Number(r.rating),
        total_reviews: Number(r.reviews_count),
        prime: true,
        delivery: 'Free One-Day Delivery with Prime',
        availability: r.stock > 0 ? 'In Stock' : 'Out of Stock',
        thumbnail: imgs[0],
        category: r.category,
        specifications: specs
      };
    });
    res.json({
      status: 'SUCCESS',
      marketplace: 'Amazon.in India',
      total_results: amazonItems.length,
      products: amazonItems
    });
  });

  // Flipkart Plus REST API Proxy Endpoint
  app.get('/api/flipkart/products', (req, res) => {
    const conn = DatabaseManager.getInstance().getConnection();
    const q = req.query.q ? String(req.query.q).toLowerCase() : '';
    const category = req.query.category ? String(req.query.category) : '';
    let sql = 'SELECT * FROM products WHERE status = "approved"';
    const params: string[] = [];
    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (q) {
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
    sql += ' LIMIT 60';
    const stmt = conn.prepareStatement(sql);
    for (let i = 0; i < params.length; i++) stmt.setString(i + 1, params[i]);
    const rows = stmt.executeQuery();
    const flipkartItems = rows.map((r: any) => {
      let specs: any = {};
      try { specs = JSON.parse(r.specifications || '{}'); } catch {}
      let imgs: string[] = [];
      try { imgs = JSON.parse(r.images || '[]'); } catch { imgs = [r.images]; }
      return {
        fsn: specs['Flipkart FSN'] || `FSN${r.id.toUpperCase()}`,
        product_name: r.name,
        brand: specs['Brand'] || r.seller_name,
        pricing: { selling_price: Number(r.price), maximum_retail_price: Number(r.original_price), discount_percentage: Number(r.discount) },
        f_assured: true,
        ratings_and_reviews: { rating: Number(r.rating), count: Number(r.reviews_count) },
        stock_status: r.stock > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK',
        image_url: imgs[0],
        category: r.category,
        specifications: specs
      };
    });
    res.json({
      status: 'SUCCESS',
      marketplace: 'Flipkart Plus India',
      total_results: flipkartItems.length,
      products: flipkartItems
    });
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'OK',
      architecture: 'Java Servlets + JDBC + SQL',
      timestamp: new Date().toISOString(),
    });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 MarketHub Full-Stack Server running on http://0.0.0.0:${PORT}`);
    console.log(`📡 Java Servlet & JDBC layer active on /api/*`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
