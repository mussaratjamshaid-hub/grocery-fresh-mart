import { query } from '../config/db.js';
import { computeTotals, salePrice } from './pricing.js';

const ITEM_FIELDS = `p.id, p.name, p.slug, p.unit, p.price, p.discount_price, p.stock, p.image_url, p.is_active,
                     c.name AS category_name`;

/** Builds the standard cart response from [{ productId, quantity }] lines. */
export async function priceLines(lines) {
  const ids = [...new Set(lines.map((l) => Number(l.productId)).filter(Boolean))];
  if (!ids.length) return { items: [], totals: computeTotals([]), count: 0 };
  const { rows } = await query(
    `SELECT ${ITEM_FIELDS} FROM products p JOIN categories c ON c.id = p.category_id WHERE p.id = ANY($1::int[])`,
    [ids],
  );
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = [];
  for (const l of lines) {
    const p = byId.get(Number(l.productId));
    if (!p || !p.is_active) continue;
    const quantity = Math.min(Math.max(Number(l.quantity) || 1, 1), 99);
    items.push({
      productId: p.id,
      quantity,
      product: p,
      unitPrice: salePrice(p),
      lineTotal: Math.round(salePrice(p) * quantity * 100) / 100,
      available: p.stock >= quantity,
    });
  }
  const totals = computeTotals(items.map((i) => ({ ...i.product, quantity: i.quantity })));
  return { items, totals, count: items.reduce((n, i) => n + i.quantity, 0) };
}

export async function getOrCreateCartId(userId, client = { query }) {
  const r = await client.query(
    `INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW() RETURNING id`,
    [userId],
  );
  return r.rows[0].id;
}

export async function getUserCart(userId) {
  const { rows } = await query(
    `SELECT ci.product_id AS "productId", ci.quantity FROM cart_items ci
     JOIN carts c ON c.id = ci.cart_id WHERE c.user_id = $1 ORDER BY ci.added_at`,
    [userId],
  );
  return priceLines(rows);
}
