import { Router } from 'express';
import { body, param } from 'express-validator';
import { query } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getOrCreateCartId, getUserCart, priceLines } from '../services/cart.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

const itemsRule = [
  body('items').isArray({ max: 100 }).withMessage('items must be an array'),
  body('items.*.productId').isInt({ min: 1 }).toInt(),
  body('items.*.quantity').isInt({ min: 1, max: 99 }).toInt(),
];

// Public: price a guest cart stored in the browser, using the same rules as checkout.
router.post('/quote', itemsRule, validate, async (req, res) => {
  res.json(await priceLines(req.body.items));
});

router.use(requireUser);

router.get('/', async (req, res) => res.json(await getUserCart(req.user.id)));

async function loadProduct(id) {
  const { rows } = await query('SELECT id, name, stock, is_active FROM products WHERE id = $1', [id]);
  const p = rows[0];
  if (!p || !p.is_active) throw new HttpError(404, 'Product not found');
  return p;
}

router.post(
  '/items',
  body('productId').isInt({ min: 1 }).toInt(),
  body('quantity').optional().isInt({ min: 1, max: 99 }).toInt(),
  validate,
  async (req, res) => {
    const qty = req.body.quantity || 1;
    const p = await loadProduct(req.body.productId);
    const cartId = await getOrCreateCartId(req.user.id);
    const current = await query('SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, p.id]);
    const next = (current.rows[0]?.quantity || 0) + qty;
    if (p.stock < next) throw new HttpError(409, p.stock === 0 ? `${p.name} is out of stock` : `Only ${p.stock} of ${p.name} available`);
    await query(
      `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1,$2,$3)
       ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = $3`,
      [cartId, p.id, Math.min(next, 99)],
    );
    res.status(201).json(await getUserCart(req.user.id));
  },
);

router.put(
  '/items/:productId',
  param('productId').isInt({ min: 1 }).toInt(),
  body('quantity').isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99').toInt(),
  validate,
  async (req, res) => {
    const p = await loadProduct(req.params.productId);
    if (p.stock < req.body.quantity) throw new HttpError(409, `Only ${p.stock} of ${p.name} available`);
    const cartId = await getOrCreateCartId(req.user.id);
    const r = await query('UPDATE cart_items SET quantity = $1 WHERE cart_id = $2 AND product_id = $3',
      [req.body.quantity, cartId, p.id]);
    if (!r.rowCount) throw new HttpError(404, 'Item is not in your cart');
    res.json(await getUserCart(req.user.id));
  },
);

router.delete('/items/:productId', param('productId').isInt({ min: 1 }).toInt(), validate, async (req, res) => {
  const cartId = await getOrCreateCartId(req.user.id);
  await query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cartId, req.params.productId]);
  res.json(await getUserCart(req.user.id));
});

router.delete('/', async (req, res) => {
  const cartId = await getOrCreateCartId(req.user.id);
  await query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
  res.json(await getUserCart(req.user.id));
});

// Merge a guest (browser) cart into the account cart after login.
router.post('/merge', itemsRule, validate, async (req, res) => {
  const cartId = await getOrCreateCartId(req.user.id);
  for (const { productId, quantity } of req.body.items) {
    const { rows } = await query('SELECT stock FROM products WHERE id = $1 AND is_active', [productId]);
    if (!rows[0] || rows[0].stock < 1) continue;
    await query(
      `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1,$2,LEAST($3::int,$4::int,99))
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $4::int, 99)`,
      [cartId, productId, quantity, rows[0].stock],
    );
  }
  res.json(await getUserCart(req.user.id));
});

export default router;
