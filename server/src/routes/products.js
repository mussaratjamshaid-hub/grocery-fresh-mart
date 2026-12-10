import { Router } from 'express';
import { body, param, query as q } from 'express-validator';
import { query } from '../config/db.js';
import { validate } from '../middleware/validate.js';
import { requireUser } from '../middleware/auth.js';
import { listProducts, getProductBy, PRODUCT_SELECT } from '../services/catalog.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

router.get(
  '/',
  q('q').optional().isString().trim().isLength({ max: 100 }),
  q('category').optional().isSlug(),
  q('sort').optional().isIn(['newest', 'price_asc', 'price_desc', 'best_selling', 'rating', 'name', 'discount']),
  q('minPrice').optional().isFloat({ min: 0 }).toFloat(),
  q('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  q('page').optional().isInt({ min: 1 }).toInt(),
  q('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  validate,
  async (req, res) => {
    const flag = (v) => v === 'true' || v === '1';
    const result = await listProducts({
      q: req.query.q,
      category: req.query.category,
      sort: req.query.sort,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      onSale: flag(req.query.onSale),
      featured: flag(req.query.featured),
      inStock: flag(req.query.inStock),
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json(result);
  },
);

// Lightweight suggestions for the header search box
router.get('/search/suggest', q('q').isString().trim().isLength({ min: 1, max: 100 }), validate, async (req, res) => {
  const { rows } = await query(
    `SELECT id, name, slug, image_url, price, discount_price, unit FROM products
     WHERE is_active AND name ILIKE $1 ORDER BY name LIMIT 6`,
    [`%${req.query.q}%`],
  );
  res.json(rows);
});

router.get('/:slug', param('slug').isSlug(), validate, async (req, res) => {
  const product = await getProductBy('slug', req.params.slug);
  if (!product || !product.is_active) throw new HttpError(404, 'Product not found');
  const [reviews, related] = await Promise.all([
    query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name
       FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.product_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
      [product.id],
    ),
    query(`${PRODUCT_SELECT} WHERE p.category_id = $1 AND p.id <> $2 AND p.is_active ORDER BY sold DESC LIMIT 4`,
      [product.category_id, product.id]),
  ]);
  res.json({ ...product, reviews: reviews.rows, related: related.rows });
});

router.post(
  '/:id/reviews',
  requireUser,
  param('id').isInt({ min: 1 }).toInt(),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
  body('comment').isString().trim().isLength({ min: 3, max: 1000 }).withMessage('Review must be 3–1000 characters'),
  validate,
  async (req, res) => {
    const exists = await query('SELECT 1 FROM products WHERE id = $1 AND is_active', [req.params.id]);
    if (!exists.rowCount) throw new HttpError(404, 'Product not found');
    const { rows } = await query(
      `INSERT INTO reviews (product_id, user_id, rating, comment) VALUES ($1,$2,$3,$4)
       ON CONFLICT (product_id, user_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = NOW()
       RETURNING id, rating, comment, created_at`,
      [req.params.id, req.user.id, req.body.rating, req.body.comment],
    );
    res.status(201).json(rows[0]);
  },
);

export default router;
