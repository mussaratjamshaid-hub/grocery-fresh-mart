import { Router } from 'express';
import { body, param } from 'express-validator';
import { query, withTransaction } from '../config/db.js';
import { requireUser } from '../middleware/auth.js';
import { validate, PK_PHONE, PHONE_MESSAGE } from '../middleware/validate.js';
import { computeTotals, generateOrderCode, salePrice } from '../services/pricing.js';
import { getProvider, listPaymentMethods } from '../services/payments.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

router.get('/payment-methods', (_req, res) => res.json(listPaymentMethods()));

router.use(requireUser);

router.post(
  '/',
  body('fullName').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter your full name'),
  body('phone').trim().matches(PK_PHONE).withMessage(PHONE_MESSAGE),
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('address').isString().trim().isLength({ min: 10, max: 300 }).withMessage('Enter your complete address (house, street, area)'),
  body('city').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your city'),
  body('notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
  body('paymentMethod').isIn(['cod', 'card']).withMessage('Choose a payment method'),
  body('saveAddress').optional().isBoolean().toBoolean(),
  validate,
  async (req, res) => {
    const provider = getProvider(req.body.paymentMethod);
    const { fullName, phone, email, address, city, notes, saveAddress } = req.body;

    const order = await withTransaction(async (c) => {
      // Lock the cart lines and products so stock cannot be oversold by concurrent orders.
      const { rows: lines } = await c.query(
        `SELECT ci.quantity, p.id, p.name, p.price, p.discount_price, p.stock, p.image_url, p.is_active
         FROM cart_items ci
         JOIN carts ca ON ca.id = ci.cart_id
         JOIN products p ON p.id = ci.product_id
         WHERE ca.user_id = $1 ORDER BY p.id FOR UPDATE OF p`,
        [req.user.id],
      );
      if (!lines.length) throw new HttpError(400, 'Your cart is empty');
      for (const l of lines) {
        if (!l.is_active) throw new HttpError(409, `${l.name} is no longer available`);
        if (l.stock < l.quantity) throw new HttpError(409, `Only ${l.stock} of ${l.name} left in stock. Please update your cart.`);
      }

      const totals = computeTotals(lines);
      let addressId = null;
      if (saveAddress) {
        const a = await c.query(
          `INSERT INTO addresses (user_id, label, full_name, phone, address, city, is_default)
           VALUES ($1,'Home',$2,$3,$4,$5, NOT EXISTS (SELECT 1 FROM addresses WHERE user_id = $1)) RETURNING id`,
          [req.user.id, fullName, phone, address, city],
        );
        addressId = a.rows[0].id;
      }

      const { rows } = await c.query(
        `INSERT INTO orders (order_code, user_id, address_id, customer_name, phone, email, address, city, notes,
                             subtotal, discount, delivery_fee, total, payment_method)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [generateOrderCode(), req.user.id, addressId, fullName, phone, email, address, city, notes || null,
          totals.subtotal, totals.discount, totals.deliveryFee, totals.total, provider.method],
      );
      const created = rows[0];

      for (const l of lines) {
        const price = salePrice(l);
        await c.query(
          `INSERT INTO order_items (order_id, product_id, product_name, image_url, unit_price, sale_price, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [created.id, l.id, l.name, l.image_url, l.price, price, l.quantity, price * l.quantity],
        );
        await c.query('UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2', [l.quantity, l.id]);
      }
      await c.query(`INSERT INTO order_status_history (order_id, status, note) VALUES ($1,'Pending','Order placed')`, [created.id]);
      await provider.createPayment(c, created);
      await c.query('DELETE FROM cart_items WHERE cart_id = (SELECT id FROM carts WHERE user_id = $1)', [req.user.id]);
      return created;
    });

    res.status(201).json({ orderCode: order.order_code, total: order.total, status: order.status });
  },
);

router.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT o.id, o.order_code, o.total, o.status, o.payment_method, o.created_at,
            COALESCE(SUM(oi.quantity), 0)::int AS item_count,
            (ARRAY_AGG(oi.image_url ORDER BY oi.id))[1:3] AS images
     FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE o.user_id = $1 GROUP BY o.id ORDER BY o.created_at DESC`,
    [req.user.id],
  );
  res.json(rows);
});

export async function loadOrderDetail(whereSql, params) {
  const { rows } = await query(`SELECT * FROM orders WHERE ${whereSql}`, params);
  const order = rows[0];
  if (!order) return null;
  const [items, history, payment] = await Promise.all([
    query(`SELECT oi.*, p.slug FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1 ORDER BY oi.id`, [order.id]),
    query('SELECT status, note, created_at FROM order_status_history WHERE order_id = $1 ORDER BY created_at, id', [order.id]),
    query('SELECT method, provider, amount, status, paid_at FROM payments WHERE order_id = $1', [order.id]),
  ]);
  return { ...order, items: items.rows, history: history.rows, payment: payment.rows[0] || null };
}

router.get('/:code', param('code').matches(/^GFM-\d{6}-[A-F0-9]{6}$/), validate, async (req, res) => {
  const order = await loadOrderDetail('order_code = $1 AND user_id = $2', [req.params.code, req.user.id]);
  if (!order) throw new HttpError(404, 'Order not found');
  res.json(order);
});

router.post('/:code/cancel', param('code').matches(/^GFM-\d{6}-[A-F0-9]{6}$/), validate, async (req, res) => {
  await withTransaction(async (c) => {
    const { rows } = await c.query('SELECT id, status FROM orders WHERE order_code = $1 AND user_id = $2 FOR UPDATE',
      [req.params.code, req.user.id]);
    const order = rows[0];
    if (!order) throw new HttpError(404, 'Order not found');
    if (!['Pending', 'Confirmed'].includes(order.status)) {
      throw new HttpError(409, `Orders that are ${order.status.toLowerCase()} can no longer be cancelled`);
    }
    await cancelOrder(c, order.id, 'Cancelled by customer');
  });
  res.json(await loadOrderDetail('order_code = $1 AND user_id = $2', [req.params.code, req.user.id]));
});

/** Marks an order cancelled, restocks its items and voids the payment. Must run in a transaction. */
export async function cancelOrder(c, orderId, note) {
  await c.query(`UPDATE orders SET status = 'Cancelled', updated_at = NOW() WHERE id = $1`, [orderId]);
  await c.query(
    `UPDATE products p SET stock = p.stock + oi.quantity, updated_at = NOW()
     FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`,
    [orderId],
  );
  await c.query(`UPDATE payments SET status = 'Cancelled' WHERE order_id = $1 AND status = 'Pending'`, [orderId]);
  await c.query(`INSERT INTO order_status_history (order_id, status, note) VALUES ($1,'Cancelled',$2)`, [orderId, note]);
}

export default router;
