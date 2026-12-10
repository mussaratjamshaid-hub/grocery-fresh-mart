import crypto from 'node:crypto';
import { env } from '../config/env.js';

const round = (n) => Math.round(n * 100) / 100;

/** Effective selling price for a product row. */
export const salePrice = (p) => (p.discount_price != null ? Number(p.discount_price) : Number(p.price));

/**
 * Compute order totals from lines of { price, discount_price, quantity }.
 * subtotal = sum of list prices, discount = savings from discounted items,
 * delivery is free once the discounted amount reaches the threshold.
 */
export function computeTotals(lines) {
  let subtotal = 0;
  let discount = 0;
  for (const l of lines) {
    subtotal += Number(l.price) * l.quantity;
    discount += (Number(l.price) - salePrice(l)) * l.quantity;
  }
  const afterDiscount = subtotal - discount;
  const deliveryFee = lines.length === 0 || afterDiscount >= env.freeDeliveryThreshold ? 0 : env.deliveryFee;
  return {
    subtotal: round(subtotal),
    discount: round(discount),
    deliveryFee: round(deliveryFee),
    total: round(afterDiscount + deliveryFee),
    freeDeliveryThreshold: env.freeDeliveryThreshold,
  };
}

/** Human-friendly unique order id, e.g. GFM-261208-7KQ2XD */
export function generateOrderCode(date = new Date()) {
  const ymd = date.toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
  return `GFM-${ymd}-${rand}`;
}

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
