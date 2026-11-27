import { HttpServlet, HttpServletRequest, HttpServletResponse } from './HttpServlet';
import { DatabaseManager } from '../jdbc/DatabaseManager';

export class ProductServlet extends HttpServlet {
  protected async doGet(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();

    // Check if fetching single product by ID (e.g., /api/products/prod_1)
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    if (parts.length === 3 && parts[1] === 'products' && parts[2] !== 'seller') {
      const prodId = parts[2];
      const stmt = conn.prepareStatement('SELECT * FROM products WHERE id = ?');
      stmt.setString(1, prodId);
      const rows = stmt.executeQuery();
      if (rows.length === 0) {
        res.sendError(404, `Product not found with ID: ${prodId}`);
        return;
      }
      const p = this.formatProduct(rows[0]);
      res.sendJson(p);
      return;
    }

    // List products with filtering, search, sorting and pagination
    const q = req.getParameter('q')?.trim() || '';
    const category = req.getParameter('category') || 'All';
    const minPrice = req.getParameter('min') ? Number(req.getParameter('min')) : null;
    const maxPrice = req.getParameter('max') ? Number(req.getParameter('max')) : null;
    const sortBy = req.getParameter('sort') || 'popularity';
    const page = Math.max(1, Number(req.getParameter('page') || 1));
    const limit = Math.max(1, Math.min(250, Number(req.getParameter('limit') || 12)));
    const sellerId = req.getParameter('sellerId');
    const status = req.getParameter('status');

    let sql = 'SELECT * FROM products WHERE 1=1';
    const params: { type: 'string' | 'double' | 'int'; val: any }[] = [];

    // Filter by seller if requested
    if (sellerId) {
      sql += ' AND seller_id = ?';
      params.push({ type: 'string', val: sellerId });
    }

    // Filter by status (default: approved for general storefront unless seller/admin requests)
    if (status) {
      sql += ' AND status = ?';
      params.push({ type: 'string', val: status });
    } else if (!sellerId) {
      // General buyers view approved products
      sql += ' AND status = ?';
      params.push({ type: 'string', val: 'approved' });
    }

    // Filter by category
    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push({ type: 'string', val: category });
    }

    // Search query in name, description, seller_name, category
    if (q) {
      sql += ' AND (LOWER(name) LIKE ? OR LOWER(seller_name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)';
      const searchPattern = `%${q.toLowerCase()}%`;
      params.push({ type: 'string', val: searchPattern });
      params.push({ type: 'string', val: searchPattern });
      params.push({ type: 'string', val: searchPattern });
      params.push({ type: 'string', val: searchPattern });
    }

    // Min price
    if (minPrice !== null && !isNaN(minPrice)) {
      sql += ' AND price >= ?';
      params.push({ type: 'double', val: minPrice });
    }

    // Max price
    if (maxPrice !== null && !isNaN(maxPrice)) {
      sql += ' AND price <= ?';
      params.push({ type: 'double', val: maxPrice });
    }

    // Sorting
    switch (sortBy) {
      case 'price_asc':
        sql += ' ORDER BY price ASC';
        break;
      case 'price_desc':
        sql += ' ORDER BY price DESC';
        break;
      case 'rating_desc':
        sql += ' ORDER BY rating DESC, reviews_count DESC';
        break;
      case 'newest':
        sql += ' ORDER BY created_at DESC';
        break;
      case 'popularity':
      default:
        sql += ' ORDER BY best_seller DESC, trending DESC, reviews_count DESC';
        break;
    }

    // Prepare and execute for total count
    const countSql = `SELECT COUNT(*) as total FROM (${sql})`;
    const countStmt = conn.prepareStatement(countSql);
    for (let i = 0; i < params.length; i++) {
      if (params[i].type === 'string') countStmt.setString(i + 1, params[i].val);
      else if (params[i].type === 'double') countStmt.setDouble(i + 1, params[i].val);
      else countStmt.setInt(i + 1, params[i].val);
    }
    const countResult = countStmt.executeQuery();
    const total = countResult[0]?.total || 0;

    // Apply pagination
    sql += ' LIMIT ? OFFSET ?';
    const offset = (page - 1) * limit;

    const listStmt = conn.prepareStatement(sql);
    let paramIndex = 1;
    for (let i = 0; i < params.length; i++) {
      if (params[i].type === 'string') listStmt.setString(paramIndex++, params[i].val);
      else if (params[i].type === 'double') listStmt.setDouble(paramIndex++, params[i].val);
      else listStmt.setInt(paramIndex++, params[i].val);
    }
    listStmt.setInt(paramIndex++, limit);
    listStmt.setInt(paramIndex++, offset);

    const rows = listStmt.executeQuery();
    const products = rows.map((r: any) => this.formatProduct(r));

    res.sendJson({
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  }

  protected async doPost(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const body = req.getBody();
    const session = req.getSession();
    const currentUser = session?.getAttribute('user');

    if (!body.name || !body.price || body.stock === undefined) {
      res.sendError(400, 'Missing required fields: name, price, stock');
      return;
    }

    const prodId = body.id || `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const sellerId = body.sellerId || (currentUser ? currentUser.id : 'seller_audiohub');
    const sellerName = body.sellerName || (currentUser ? currentUser.name : 'AudioHub');
    const images = Array.isArray(body.images) ? body.images : [body.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'];
    const originalPrice = body.originalPrice || body.price;
    const discount = body.discount || Math.round(((originalPrice - body.price) / originalPrice) * 100);

    const stmt = conn.prepareStatement(`
      INSERT INTO products (
        id, seller_id, seller_name, name, description, category, images,
        price, original_price, discount, stock, rating, reviews_count,
        status, featured, trending, best_seller, flash_deal, specifications, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.setString(1, prodId);
    stmt.setString(2, sellerId);
    stmt.setString(3, sellerName);
    stmt.setString(4, body.name);
    stmt.setString(5, body.description || '');
    stmt.setString(6, body.category || 'Electronics');
    stmt.setString(7, JSON.stringify(images));
    stmt.setDouble(8, Number(body.price));
    stmt.setDouble(9, Number(originalPrice));
    stmt.setInt(10, discount);
    stmt.setInt(11, Number(body.stock));
    stmt.setDouble(12, 5.0);
    stmt.setInt(13, 0);
    stmt.setString(14, body.status || 'approved');
    stmt.setInt(15, body.featured ? 1 : 0);
    stmt.setInt(16, body.trending ? 1 : 0);
    stmt.setInt(17, body.bestSeller ? 1 : 0);
    stmt.setInt(18, body.flashDeal ? 1 : 0);
    stmt.setString(19, JSON.stringify(body.specifications || {}));
    stmt.setString(20, new Date().toISOString());

    stmt.executeUpdate();

    // Query newly created product
    const queryStmt = conn.prepareStatement('SELECT * FROM products WHERE id = ?');
    queryStmt.setString(1, prodId);
    const created = queryStmt.executeQuery()[0];

    res.setStatus(201).sendJson(this.formatProduct(created));
  }

  protected async doPut(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const prodId = parts[2];
    const body = req.getBody();

    if (!prodId) {
      res.sendError(400, 'Product ID missing in URI');
      return;
    }

    const checkStmt = conn.prepareStatement('SELECT * FROM products WHERE id = ?');
    checkStmt.setString(1, prodId);
    const existing = checkStmt.executeQuery()[0];
    if (!existing) {
      res.sendError(404, 'Product not found');
      return;
    }

    const name = body.name !== undefined ? body.name : existing.name;
    const price = body.price !== undefined ? Number(body.price) : existing.price;
    const originalPrice = body.originalPrice !== undefined ? Number(body.originalPrice) : existing.original_price;
    const stock = body.stock !== undefined ? Number(body.stock) : existing.stock;
    const status = body.status !== undefined ? body.status : existing.status;
    const category = body.category !== undefined ? body.category : existing.category;
    const description = body.description !== undefined ? body.description : existing.description;
    const discount = Math.round(((originalPrice - price) / originalPrice) * 100);

    const updateStmt = conn.prepareStatement(`
      UPDATE products
      SET name = ?, price = ?, original_price = ?, discount = ?, stock = ?,
          status = ?, category = ?, description = ?
      WHERE id = ?
    `);

    updateStmt.setString(1, name);
    updateStmt.setDouble(2, price);
    updateStmt.setDouble(3, originalPrice);
    updateStmt.setInt(4, discount);
    updateStmt.setInt(5, stock);
    updateStmt.setString(6, status);
    updateStmt.setString(7, category);
    updateStmt.setString(8, description);
    updateStmt.setString(9, prodId);

    updateStmt.executeUpdate();

    const fetchStmt = conn.prepareStatement('SELECT * FROM products WHERE id = ?');
    fetchStmt.setString(1, prodId);
    const updated = fetchStmt.executeQuery()[0];

    res.sendJson(this.formatProduct(updated));
  }

  protected async doDelete(req: HttpServletRequest, res: HttpServletResponse): Promise<void> {
    const conn = DatabaseManager.getInstance().getConnection();
    const uri = req.getRequestURI();
    const parts = uri.split('?')[0].split('/').filter(Boolean);
    const prodId = parts[2];

    if (!prodId) {
      res.sendError(400, 'Product ID missing in URI');
      return;
    }

    const delStmt = conn.prepareStatement('DELETE FROM products WHERE id = ?');
    delStmt.setString(1, prodId);
    const affected = delStmt.executeUpdate();

    if (affected === 0) {
      res.sendError(404, 'Product not found');
      return;
    }

    res.sendJson({ success: true, message: `Product ${prodId} deleted successfully` });
  }

  private formatProduct(row: any): any {
    let images: string[] = [];
    try {
      images = JSON.parse(row.images || '[]');
    } catch {
      images = [row.images];
    }

    let specifications: Record<string, string> = {};
    try {
      specifications = JSON.parse(row.specifications || '{}');
    } catch {
      specifications = {};
    }

    return {
      id: row.id,
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      name: row.name,
      description: row.description,
      category: row.category,
      images,
      price: Number(row.price),
      originalPrice: Number(row.original_price),
      discount: Number(row.discount),
      stock: Number(row.stock),
      rating: Number(row.rating),
      reviewsCount: Number(row.reviews_count),
      status: row.status,
      featured: Boolean(row.featured),
      trending: Boolean(row.trending),
      bestSeller: Boolean(row.best_seller),
      flashDeal: Boolean(row.flash_deal),
      specifications,
      createdAt: row.created_at,
    };
  }
}
