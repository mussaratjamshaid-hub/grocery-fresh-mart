import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, param, query as q } from 'express-validator';
import { query, withTransaction } from '../config/db.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { listProducts, getProductBy } from '../services/catalog.js';
import { ORDER_STATUSES } from '../services/pricing.js';
import { HttpError } from '../utils/httpError.js';
import { cancelOrder, loadOrderDetail } from './orders.js';

const router = Router();
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const idParam = [param('id').isInt({ min: 1 }).toInt()];

// ---------- Auth ----------
router.post(
  '/auth/login',
  body('email').isEmail().withMessage('Enter a valid email').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
  async (req, res) => {
    const { rows } = await query('SELECT * FROM admins WHERE email = $1', [req.body.email]);
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(req.body.password, admin.password_hash))) {
      throw new HttpError(401, 'Incorrect admin email or password');
    }
    await query('UPDATE admins SET last_login_at = NOW() WHERE id = $1', [admin.id]);
    res.json({
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
      token: signToken({ sub: admin.id, type: 'admin', role: admin.role }),
    });
  },
);

router.use(requireAdmin);

router.get('/auth/me', async (req, res) => {
  const { rows } = await query('SELECT id, name, email, role, last_login_at FROM admins WHERE id = $1', [req.admin.id]);
  if (!rows[0]) throw new HttpError(401, 'Admin not found');
  res.json(rows[0]);
});

// ---------- Dashboard analytics (all from live database rows) ----------
router.get('/stats', async (_req, res) => {
  const [totals, revenue, byStatus, top, byCategory, recent, lowStock] = await Promise.all([
    query(`SELECT
        COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'), 0) AS total_sales,
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending_orders,
        COALESCE(AVG(total) FILTER (WHERE status <> 'Cancelled'), 0) AS avg_order_value,
        COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled' AND created_at >= NOW() - INTERVAL '30 days'), 0) AS sales_30d,
        (SELECT COUNT(*) FROM users)::int AS total_customers,
        (SELECT COUNT(*) FROM products)::int AS total_products
      FROM orders`),
    query(`SELECT to_char(d::date, 'YYYY-MM-DD') AS date,
             COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'Cancelled'), 0) AS revenue,
             COUNT(o.id)::int AS orders
           FROM generate_series(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, INTERVAL '1 day') d
           LEFT JOIN orders o ON o.created_at::date = d::date
           GROUP BY d ORDER BY d`),
    query(`SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`),
    query(`SELECT oi.product_name AS name, SUM(oi.quantity)::int AS quantity, SUM(oi.line_total) AS revenue
           FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'Cancelled'
           GROUP BY oi.product_name ORDER BY quantity DESC LIMIT 6`),
    query(`SELECT c.name, COALESCE(SUM(oi.line_total) FILTER (WHERE o.status <> 'Cancelled'), 0) AS revenue
           FROM categories c
           LEFT JOIN products p ON p.category_id = c.id
           LEFT JOIN order_items oi ON oi.product_id = p.id
           LEFT JOIN orders o ON o.id = oi.order_id
           GROUP BY c.name ORDER BY revenue DESC`),
    query(`SELECT id, order_code, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 8`),
    query(`SELECT id, name, stock, image_url FROM products WHERE stock <= 20 ORDER BY stock ASC LIMIT 8`),
  ]);
  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  byStatus.rows.forEach((r) => { statusCounts[r.status] = r.count; });
  res.json({
    totals: totals.rows[0],
    revenueByDay: revenue.rows,
    ordersByStatus: ORDER_STATUSES.map((s) => ({ status: s, count: statusCounts[s] })),
    topProducts: top.rows,
    salesByCategory: byCategory.rows,
    recentOrders: recent.rows,
    lowStock: lowStock.rows,
  });
});

// ---------- Products ----------
const productRules = [
  body('name').isString().trim().isLength({ min: 2, max: 150 }).withMessage('Name must be 2–150 characters'),
  body('categoryId').isInt({ min: 1 }).withMessage('Choose a category').toInt(),
  body('description').isString().trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be at least 10 characters'),
  body('details').optional({ values: 'null' }).isString().trim().isLength({ max: 4000 }),
  body('unit').isString().trim().isLength({ min: 1, max: 40 }).withMessage('Unit is required, e.g. 1 kg'),
  body('price').isFloat({ gt: 0, max: 10000000 }).withMessage('Price must be greater than 0').toFloat(),
  body('discountPrice').optional({ values: 'falsy' }).isFloat({ gt: 0 }).withMessage('Discount price must be greater than 0').toFloat()
    .custom((v, { req }) => v < req.body.price).withMessage('Discount price must be lower than the regular price'),
  body('stock').isInt({ min: 0, max: 1000000 }).withMessage('Stock must be 0 or more').toInt(),
  body('imageUrl').isURL({ protocols: ['https', 'http'], require_protocol: true }).withMessage('Enter a valid image URL (https://…)'),
  body('isFeatured').optional().isBoolean().toBoolean(),
  body('isActive').optional().isBoolean().toBoolean(),
  validate,
];

async function uniqueSlug(name, excludeId = 0) {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; ; i++) {
    const r = await query('SELECT 1 FROM products WHERE slug = $1 AND id <> $2', [slug, excludeId]);
    if (!r.rowCount) return slug;
    slug = `${base}-${i}`;
  }
}

router.get('/products', q('page').optional().isInt({ min: 1 }).toInt(), validate, async (req, res) => {
  res.json(await listProducts({
    q: req.query.q, category: req.query.category, sort: req.query.sort || 'newest',
    includeInactive: true, page: req.query.page, limit: req.query.limit || 20,
    inStock: req.query.inStock === 'true',
  }));
});

router.get('/products/:id', idParam, validate, async (req, res) => {
  const p = await getProductBy('id', req.params.id);
  if (!p) throw new HttpError(404, 'Product not found');
  res.json(p);
});

router.post('/products', productRules, async (req, res) => {
  const b = req.body;
  const slug = await uniqueSlug(b.name);
  const { rows } = await query(
    `INSERT INTO products (category_id, name, slug, description, details, unit, price, discount_price, stock,
                           image_url, is_featured, is_active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [b.categoryId, b.name, slug, b.description, b.details || null, b.unit, b.price, b.discountPrice || null,
      b.stock, b.imageUrl, b.isFeatured ?? false, b.isActive ?? true],
  );
  res.status(201).json(await getProductBy('id', rows[0].id));
});

router.put('/products/:id', idParam, productRules, async (req, res) => {
  const b = req.body;
  const slug = await uniqueSlug(b.name, req.params.id);
  const r = await query(
    `UPDATE products SET category_id=$1, name=$2, slug=$3, description=$4, details=$5, unit=$6, price=$7,
       discount_price=$8, stock=$9, image_url=$10, is_featured=$11, is_active=$12, updated_at=NOW()
     WHERE id=$13`,
    [b.categoryId, b.name, slug, b.description, b.details || null, b.unit, b.price, b.discountPrice || null,
      b.stock, b.imageUrl, b.isFeatured ?? false, b.isActive ?? true, req.params.id],
  );
  if (!r.rowCount) throw new HttpError(404, 'Product not found');
  res.json(await getProductBy('id', req.params.id));
});

router.patch(
  '/products/:id/stock',
  idParam,
  body('stock').isInt({ min: 0, max: 1000000 }).withMessage('Stock must be 0 or more').toInt(),
  validate,
  async (req, res) => {
    const { rows } = await query('UPDATE products SET stock = $1, updated_at = NOW() WHERE id = $2 RETURNING id, stock',
      [req.body.stock, req.params.id]);
    if (!rows[0]) throw new HttpError(404, 'Product not found');
    res.json(rows[0]);
  },
);

router.delete('/products/:id', idParam, validate, async (req, res) => {
  // Order history keeps a snapshot of name/price, so past orders stay intact.
  const r = await query('DELETE FROM products WHERE id = $1', [req.params.id]);
  if (!r.rowCount) throw new HttpError(404, 'Product not found');
  res.status(204).end();
});

// ---------- Categories ----------
const categoryRules = [
  body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
  body('description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
  body('imageUrl').optional({ values: 'falsy' }).isURL({ require_protocol: true }).withMessage('Enter a valid image URL'),
  body('sortOrder').optional().isInt({ min: 0, max: 999 }).toInt(),
  validate,
];

router.get('/categories', async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*, COUNT(p.id)::int AS product_count FROM categories c
     LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.sort_order, c.name`,
  );
  res.json(rows);
});

router.post('/categories', categoryRules, async (req, res) => {
  const b = req.body;
  const { rows } = await query(
    `INSERT INTO categories (name, slug, description, image_url, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [b.name, slugify(b.name), b.description || null, b.imageUrl || null, b.sortOrder ?? 0],
  );
  res.status(201).json(rows[0]);
});

router.put('/categories/:id', idParam, categoryRules, async (req, res) => {
  const b = req.body;
  const { rows } = await query(
    `UPDATE categories SET name=$1, slug=$2, description=$3, image_url=$4, sort_order=$5 WHERE id=$6 RETURNING *`,
    [b.name, slugify(b.name), b.description || null, b.imageUrl || null, b.sortOrder ?? 0, req.params.id],
  );
  if (!rows[0]) throw new HttpError(404, 'Category not found');
  res.json(rows[0]);
});

router.delete('/categories/:id', idParam, validate, async (req, res) => {
  const used = await query('SELECT COUNT(*)::int AS n FROM products WHERE category_id = $1', [req.params.id]);
  if (used.rows[0].n > 0) throw new HttpError(409, `Move or delete the ${used.rows[0].n} product(s) in this category first`);
  const r = await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  if (!r.rowCount) throw new HttpError(404, 'Category not found');
  res.status(204).end();
});

// ---------- Orders ----------
router.get(
  '/orders',
  q('status').optional({ values: 'falsy' }).isIn(ORDER_STATUSES),
  q('page').optional().isInt({ min: 1 }).toInt(),
  validate,
  async (req, res) => {
    const params = [];
    const where = [];
    if (req.query.status) { params.push(req.query.status); where.push(`status = $${params.length}`); }
    if (req.query.q) {
      params.push(`%${req.query.q}%`);
      where.push(`(order_code ILIKE $${params.length} OR customer_name ILIKE $${params.length} OR phone ILIKE $${params.length})`);
    }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const limit = 15;
    const page = req.query.page || 1;
    const [list, count] = await Promise.all([
      query(`SELECT id, order_code, customer_name, phone, city, total, status, payment_method, created_at
             FROM orders ${w} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`, params),
      query(`SELECT COUNT(*)::int AS n FROM orders ${w}`, params),
    ]);
    res.json({ items: list.rows, total: count.rows[0].n, page, pages: Math.max(Math.ceil(count.rows[0].n / limit), 1) });
  },
);

router.get('/orders/:id', idParam, validate, async (req, res) => {
  const order = await loadOrderDetail('id = $1', [req.params.id]);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});

// Allowed forward transitions. Delivered and Cancelled are final.
const TRANSITIONS = {
  Pending: ['Confirmed', 'Processing', 'Cancelled'],
  Confirmed: ['Processing', 'Shipped', 'Cancelled'],
  Processing: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

router.patch(
  '/orders/:id/status',
  idParam,
  body('status').isIn(ORDER_STATUSES).withMessage('Invalid status'),
  body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
  validate,
  async (req, res) => {
    const { status, note } = req.body;
    await withTransaction(async (c) => {
      const { rows } = await c.query('SELECT id, status FROM orders WHERE id = $1 FOR UPDATE', [req.params.id]);
      const order = rows[0];
      if (!order) throw new HttpError(404, 'Order not found');
      if (order.status === status) return;
      if (!TRANSITIONS[order.status].includes(status)) {
        throw new HttpError(409, `Cannot change an order from ${order.status} to ${status}`);
      }
      if (status === 'Cancelled') return cancelOrder(c, order.id, note || 'Cancelled by store');
      await c.query('UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2', [status, order.id]);
      await c.query('INSERT INTO order_status_history (order_id, status, note) VALUES ($1,$2,$3)', [order.id, status, note || null]);
      if (status === 'Delivered') {
        // Cash collected by the rider on delivery.
        await c.query(`UPDATE payments SET status = 'Paid', paid_at = NOW() WHERE order_id = $1 AND method = 'cod'`, [order.id]);
      }
    });
    res.json(await loadOrderDetail('id = $1', [req.params.id]));
  },
);

// ---------- Customers ----------
router.get('/customers', async (req, res) => {
  const params = [];
  let w = '';
  if (req.query.q) { params.push(`%${req.query.q}%`); w = 'WHERE u.name ILIKE $1 OR u.email ILIKE $1 OR u.phone ILIKE $1'; }
  const { rows } = await query(
    `SELECT u.id, u.name, u.email, u.phone, u.is_active, u.created_at,
            COUNT(o.id)::int AS order_count,
            COALESCE(SUM(o.total) FILTER (WHERE o.status <> 'Cancelled'), 0) AS total_spent,
            MAX(o.created_at) AS last_order_at
     FROM users u LEFT JOIN orders o ON o.user_id = u.id ${w}
     GROUP BY u.id ORDER BY u.created_at DESC`,
    params,
  );
  res.json(rows);
});

router.get('/customers/:id', idParam, validate, async (req, res) => {
  const [user, addresses, orders] = await Promise.all([
    query('SELECT id, name, email, phone, is_active, created_at FROM users WHERE id = $1', [req.params.id]),
    query('SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC', [req.params.id]),
    query('SELECT id, order_code, total, status, created_at FROM orders WHERE user_id = $1 ORDER BY created_at DESC', [req.params.id]),
  ]);
  if (!user.rows[0]) throw new HttpError(404, 'Customer not found');
  res.json({ ...user.rows[0], addresses: addresses.rows, orders: orders.rows });
});

router.patch('/customers/:id/status', idParam, body('isActive').isBoolean().toBoolean(), validate, async (req, res) => {
  const { rows } = await query('UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, is_active',
    [req.body.isActive, req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Customer not found');
  res.json(rows[0]);
});

// ---------- Contact messages ----------
router.get('/messages', async (_req, res) => {
  const { rows } = await query('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200');
  res.json(rows);
});

router.patch('/messages/:id/read', idParam, validate, async (req, res) => {
  const { rows } = await query('UPDATE contact_messages SET is_read = TRUE WHERE id = $1 RETURNING *', [req.params.id]);
  if (!rows[0]) throw new HttpError(404, 'Message not found');
  res.json(rows[0]);
});

export default router;
