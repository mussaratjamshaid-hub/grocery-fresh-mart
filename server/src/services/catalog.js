import { query } from '../config/db.js';

// Product rows enriched with category, average rating, review count and units sold.
export const PRODUCT_SELECT = `
  SELECT p.id, p.name, p.slug, p.description, p.details, p.unit, p.price, p.discount_price, p.stock,
         p.image_url, p.is_featured, p.is_active, p.created_at, p.updated_at, p.category_id,
         c.name AS category_name, c.slug AS category_slug,
         COALESCE(r.avg_rating, 0)::float AS rating,
         COALESCE(r.review_count, 0)::int AS review_count,
         COALESCE(s.sold, 0)::int AS sold
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN (
    SELECT product_id, ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*) AS review_count
    FROM reviews GROUP BY product_id
  ) r ON r.product_id = p.id
  LEFT JOIN (
    SELECT oi.product_id, SUM(oi.quantity) AS sold
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.status <> 'Cancelled' GROUP BY oi.product_id
  ) s ON s.product_id = p.id`;

const SORTS = {
  newest: 'p.created_at DESC',
  price_asc: 'COALESCE(p.discount_price, p.price) ASC',
  price_desc: 'COALESCE(p.discount_price, p.price) DESC',
  best_selling: 'sold DESC, p.name ASC',
  rating: 'rating DESC, review_count DESC',
  name: 'p.name ASC',
  discount: '(p.price - COALESCE(p.discount_price, p.price)) / p.price DESC',
};

/** Shared product listing used by the shop and the admin panel. */
export async function listProducts(opts = {}) {
  const {
    q, category, sort = 'newest', minPrice, maxPrice, onSale, featured, inStock,
    includeInactive = false, page = 1, limit = 12,
  } = opts;
  const where = [];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };

  if (!includeInactive) where.push('p.is_active = TRUE');
  if (q) {
    params.push(`%${q}%`);
    const i = params.length;
    where.push(`(p.name ILIKE $${i} OR p.description ILIKE $${i} OR c.name ILIKE $${i})`);
  }
  if (category) add('c.slug = ?', category);
  if (minPrice != null) add('COALESCE(p.discount_price, p.price) >= ?', minPrice);
  if (maxPrice != null) add('COALESCE(p.discount_price, p.price) <= ?', maxPrice);
  if (onSale) where.push('p.discount_price IS NOT NULL');
  if (featured) where.push('p.is_featured = TRUE');
  if (inStock) where.push('p.stock > 0');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const orderSql = SORTS[sort] || SORTS.newest;
  const lim = Math.min(Math.max(Number(limit) || 12, 1), 100);
  const pg = Math.max(Number(page) || 1, 1);

  const base = `SELECT * FROM (${PRODUCT_SELECT} ${whereSql}) x`;
  const [{ rows }, count] = await Promise.all([
    query(`${base} ORDER BY ${orderSql.replace(/p\./g, 'x.')}, x.id LIMIT ${lim} OFFSET ${(pg - 1) * lim}`, params),
    query(`SELECT COUNT(*)::int AS n FROM products p JOIN categories c ON c.id = p.category_id ${whereSql}`, params),
  ]);
  const total = count.rows[0].n;
  return { items: rows, total, page: pg, pages: Math.max(Math.ceil(total / lim), 1), limit: lim };
}

export async function getProductBy(field, value) {
  const { rows } = await query(`${PRODUCT_SELECT} WHERE p.${field} = $1`, [value]);
  return rows[0] || null;
}
