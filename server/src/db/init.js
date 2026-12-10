// Creates the schema, seeds the catalogue, ensures an admin account exists
// and (optionally) loads demo customers, reviews and orders.
// Usage: npm run db:init   |   npm run db:reset  (drops everything first)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, withTransaction } from '../config/db.js';
import { env } from '../config/env.js';
import { categories, products, demoCustomers, reviewComments } from './seedData.js';
import { computeTotals, generateOrderCode, salePrice } from '../services/pricing.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const ALL_TABLES = [
  'newsletter_subscribers', 'contact_messages', 'reviews', 'payments', 'order_status_history',
  'order_items', 'orders', 'wishlist', 'cart_items', 'carts', 'addresses', 'products',
  'categories', 'admins', 'users',
];

export async function resetDatabase() {
  await pool.query(`DROP TABLE IF EXISTS ${ALL_TABLES.join(', ')} CASCADE`);
}

export async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}

async function ensureAdmin() {
  if (!env.adminPassword) {
    console.warn('ADMIN_PASSWORD not set – skipping admin creation.');
    return;
  }
  const { rowCount } = await pool.query('SELECT 1 FROM admins WHERE email = $1', [env.adminEmail.toLowerCase()]);
  if (rowCount) return;
  const hash = await bcrypt.hash(env.adminPassword, 12);
  await pool.query(
    `INSERT INTO admins (name, email, password_hash, role) VALUES ($1, $2, $3, 'superadmin')`,
    [env.adminName, env.adminEmail.toLowerCase(), hash],
  );
  console.log(`Admin account created: ${env.adminEmail}`);
}

async function seedCatalogue() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM products');
  if (rows[0].n > 0) return false;

  await withTransaction(async (c) => {
    const catIds = {};
    for (const cat of categories) {
      const r = await c.query(
        `INSERT INTO categories (name, slug, description, image_url, sort_order)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [cat.name, cat.slug, cat.description, cat.image_url, cat.sort_order],
      );
      catIds[cat.slug] = r.rows[0].id;
    }
    // Stagger created_at so "Fresh arrivals" has a meaningful order.
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      await c.query(
        `INSERT INTO products (category_id, name, slug, description, details, unit, price, discount_price,
                               stock, image_url, is_featured, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW() - ($12 || ' hours')::interval)`,
        [catIds[p.category], p.name, p.slug, p.description, p.details, p.unit, p.price, p.discount_price,
          p.stock, p.image_url, p.is_featured, String((products.length - i) * 7 % 240 + 1)],
      );
    }
  });
  console.log(`Seeded ${categories.length} categories and ${products.length} products.`);
  return true;
}

// Deterministic pseudo-random generator so demo data is the same on every install.
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

async function seedDemoData() {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM users');
  if (rows[0].n > 0) return;
  const rand = rng(42);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  await withTransaction(async (c) => {
    const hash = await bcrypt.hash('Customer@123', 12);
    const users = [];
    for (const d of [{ name: 'Demo Customer', email: 'customer@freshmart.pk', phone: '03009876543', city: 'Lahore', address: '45-C, Gulberg III' }, ...demoCustomers]) {
      const u = await c.query(
        `INSERT INTO users (name, email, phone, password_hash, created_at)
         VALUES ($1,$2,$3,$4, NOW() - ($5 || ' days')::interval) RETURNING id`,
        [d.name, d.email, d.phone, hash, String(30 + Math.floor(rand() * 60))],
      );
      const a = await c.query(
        `INSERT INTO addresses (user_id, label, full_name, phone, address, city, is_default)
         VALUES ($1,'Home',$2,$3,$4,$5,TRUE) RETURNING id`,
        [u.rows[0].id, d.name, d.phone, d.address, d.city],
      );
      users.push({ ...d, id: u.rows[0].id, addressId: a.rows[0].id });
    }

    const prods = (await c.query('SELECT id, name, price, discount_price, image_url FROM products')).rows;

    // Reviews: 2–3 per product from different customers.
    for (const p of prods) {
      const reviewers = [...users].sort(() => rand() - 0.5).slice(0, 2 + Math.floor(rand() * 2));
      for (const u of reviewers) {
        const [rating, comment] = pick(reviewComments);
        await c.query(
          `INSERT INTO reviews (product_id, user_id, rating, comment, created_at)
           VALUES ($1,$2,$3,$4, NOW() - ($5 || ' days')::interval)`,
          [p.id, u.id, rating, comment, String(1 + Math.floor(rand() * 40))],
        );
      }
    }

    // Demo orders spread across the last 30 days, so analytics have real rows to chart.
    const statuses = ['Delivered', 'Delivered', 'Delivered', 'Delivered', 'Shipped', 'Processing', 'Confirmed', 'Pending', 'Cancelled'];
    for (let i = 0; i < 48; i++) {
      const u = pick(users);
      const daysAgo = Math.floor(rand() * 30);
      const createdAt = new Date(Date.now() - daysAgo * 86400000 - Math.floor(rand() * 36000000));
      const status = daysAgo < 2 ? pick(['Pending', 'Confirmed', 'Processing']) : pick(statuses);
      const lines = [...prods].sort(() => rand() - 0.5).slice(0, 2 + Math.floor(rand() * 4))
        .map((p) => ({ ...p, quantity: 1 + Math.floor(rand() * 3) }));
      const t = computeTotals(lines);
      const o = await c.query(
        `INSERT INTO orders (order_code, user_id, address_id, customer_name, phone, email, address, city,
                             subtotal, discount, delivery_fee, total, payment_method, status, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'cod',$13,$14,$14) RETURNING id`,
        [generateOrderCode(createdAt), u.id, u.addressId, u.name, u.phone, u.email, u.address, u.city,
          t.subtotal, t.discount, t.deliveryFee, t.total, status, createdAt],
      );
      const orderId = o.rows[0].id;
      for (const l of lines) {
        await c.query(
          `INSERT INTO order_items (order_id, product_id, product_name, image_url, unit_price, sale_price, quantity, line_total)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [orderId, l.id, l.name, l.image_url, l.price, salePrice(l), l.quantity, salePrice(l) * l.quantity],
        );
      }
      await c.query(`INSERT INTO order_status_history (order_id, status, note, created_at) VALUES ($1,'Pending','Order placed',$2)`, [orderId, createdAt]);
      if (status !== 'Pending') {
        await c.query(`INSERT INTO order_status_history (order_id, status, created_at) VALUES ($1,$2,$3)`,
          [orderId, status, new Date(createdAt.getTime() + 3600000 * 6)]);
      }
      const payStatus = status === 'Delivered' ? 'Paid' : status === 'Cancelled' ? 'Cancelled' : 'Pending';
      await c.query(
        `INSERT INTO payments (order_id, method, provider, amount, status, paid_at, created_at)
         VALUES ($1,'cod','cash',$2,$3,$4,$5)`,
        [orderId, t.total, payStatus, payStatus === 'Paid' ? createdAt : null, createdAt],
      );
    }
  });
  console.log('Seeded demo customers, reviews and 48 demo orders.');
}

export async function initDatabase({ reset = false } = {}) {
  if (reset) await resetDatabase();
  await migrate();
  await seedCatalogue();
  await ensureAdmin();
  if (env.seedDemoData) await seedDemoData();
}

// Run directly: node src/db/init.js [--reset]
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  initDatabase({ reset: process.argv.includes('--reset') })
    .then(() => { console.log('Database ready.'); return pool.end(); })
    .catch((err) => { console.error(err); process.exit(1); });
}
