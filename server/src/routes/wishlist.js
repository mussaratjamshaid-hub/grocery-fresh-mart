import { Router } from 'express';
import { param } from 'express-validator';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { PRODUCT_SELECT } from '../services/catalog.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
router.use(requireUser);

router.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT x.* FROM (${PRODUCT_SELECT}) x JOIN wishlist w ON w.product_id = x.id
     WHERE w.user_id = $1 AND x.is_active ORDER BY w.created_at DESC`,
    [req.user.id],
  );
  res.json(rows);
});

const idRule = [param('productId').isInt({ min: 1 }).toInt(), validate];

router.post('/:productId', idRule, async (req, res) => {
  const p = await query('SELECT 1 FROM products WHERE id = $1 AND is_active', [req.params.productId]);
  if (!p.rowCount) throw new HttpError(404, 'Product not found');
  await query('INSERT INTO wishlist (user_id, product_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
    [req.user.id, req.params.productId]);
  res.status(201).json({ productId: req.params.productId, inWishlist: true });
});

router.delete('/:productId', idRule, async (req, res) => {
  await query('DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2', [req.user.id, req.params.productId]);
  res.json({ productId: req.params.productId, inWishlist: false });
});

export default router;
