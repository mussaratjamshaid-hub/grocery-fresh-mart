// End-to-end API tests against a real PostgreSQL database.
// Uses TEST_DATABASE_URL (default: local grocery_fresh_mart_test) and resets it first.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/grocery_fresh_mart_test';

const { default: request } = await import('supertest');
const { createApp } = await import('../src/app.js');
const { initDatabase } = await import('../src/db/init.js');
const { pool } = await import('../src/config/db.js');

const app = createApp();
const api = () => request(app);
const state = {};

before(async () => { await initDatabase({ reset: true }); });
after(async () => { await pool.end(); });

test('health check reports database connected', async () => {
  const r = await api().get('/api/health').expect(200);
  assert.equal(r.body.database, 'connected');
});

test('catalogue: 12 categories and 48 products are seeded', async () => {
  const cats = await api().get('/api/categories').expect(200);
  assert.equal(cats.body.length, 12);
  const all = await api().get('/api/products?limit=100').expect(200);
  assert.equal(all.body.total, 48);
  assert.ok(all.body.items.every((p) => p.image_url.startsWith('https://images.unsplash.com/')));
});

test('search, category filter, price sort and best-selling sort', async () => {
  const s = await api().get('/api/products?q=banana').expect(200);
  assert.equal(s.body.items[0].name, 'Fresh Bananas');
  const c = await api().get('/api/products?category=dairy-eggs&limit=50').expect(200);
  assert.equal(c.body.total, 4);
  assert.ok(c.body.items.every((p) => p.category_slug === 'dairy-eggs'));
  const asc = await api().get('/api/products?sort=price_asc&limit=100').expect(200);
  const prices = asc.body.items.map((p) => p.discount_price ?? p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  const best = await api().get('/api/products?sort=best_selling&limit=5').expect(200);
  assert.ok(best.body.items[0].sold >= best.body.items[4].sold);
  const sale = await api().get('/api/products?onSale=true&limit=100').expect(200);
  assert.ok(sale.body.items.every((p) => p.discount_price < p.price));
  await api().get('/api/products?sort=hack;drop').expect(422);
});

test('product detail includes reviews and related products', async () => {
  const r = await api().get('/api/products/fresh-bananas').expect(200);
  assert.ok(r.body.reviews.length >= 2);
  assert.ok(r.body.related.length > 0);
  assert.ok(r.body.rating > 0);
  state.banana = r.body;
  await api().get('/api/products/does-not-exist').expect(404);
});

test('registration validates input and hashes the password', async () => {
  await api().post('/api/auth/register').send({ name: 'T', email: 'bad', password: 'weak' }).expect(422);
  const r = await api().post('/api/auth/register')
    .send({ name: 'Test Shopper', email: 'Shopper@Example.com', phone: '03001112233', password: 'Shopper@123' })
    .expect(201);
  assert.ok(r.body.token);
  assert.equal(r.body.user.email, 'shopper@example.com');
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['shopper@example.com']);
  assert.match(rows[0].password_hash, /^\$2[aby]\$12\$/);
  await api().post('/api/auth/register')
    .send({ name: 'Dup', email: 'shopper@example.com', password: 'Shopper@123' }).expect(409);
});

test('login, protected routes and profile update', async () => {
  await api().post('/api/auth/login').send({ email: 'shopper@example.com', password: 'Wrong@123' }).expect(401);
  const r = await api().post('/api/auth/login').send({ email: 'shopper@example.com', password: 'Shopper@123' }).expect(200);
  state.token = r.body.token;
  await api().get('/api/auth/me').expect(401);
  await api().get('/api/orders').expect(401);
  const me = await api().put('/api/auth/me').set('Authorization', `Bearer ${state.token}`)
    .send({ name: 'Test Shopper Updated', phone: '03001112233' }).expect(200);
  assert.equal(me.body.name, 'Test Shopper Updated');
});

test('guest cart quote applies discount and delivery fee', async () => {
  const r = await api().post('/api/cart/quote').send({ items: [{ productId: state.banana.id, quantity: 2 }] }).expect(200);
  assert.equal(r.body.totals.subtotal, 560);
  assert.equal(r.body.totals.discount, 80);
  assert.equal(r.body.totals.deliveryFee, 150);
  assert.equal(r.body.totals.total, 630);
});

test('cart: add, merge, update quantity, remove, stock limits', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  const rice = (await api().get('/api/products/super-kernel-basmati-rice')).body;
  state.rice = rice;
  let r = await api().post('/api/cart/items').set(auth).send({ productId: state.banana.id, quantity: 1 }).expect(201);
  assert.equal(r.body.count, 1);
  r = await api().post('/api/cart/merge').set(auth).send({ items: [{ productId: state.banana.id, quantity: 2 }, { productId: rice.id, quantity: 1 }] }).expect(200);
  assert.equal(r.body.items.find((i) => i.productId === state.banana.id).quantity, 3);
  r = await api().put(`/api/cart/items/${rice.id}`).set(auth).send({ quantity: 2 }).expect(200);
  assert.equal(r.body.items.find((i) => i.productId === rice.id).quantity, 2);
  // 3 bananas @240 + 2 rice @1999 = 4718 (>= 3000 so free delivery)
  assert.equal(r.body.totals.total, 4718);
  assert.equal(r.body.totals.deliveryFee, 0);
  await api().put(`/api/cart/items/${rice.id}`).set(auth).send({ quantity: 99 }).expect(409);
  const tmp = (await api().get('/api/products/potatoes')).body;
  await api().post('/api/cart/items').set(auth).send({ productId: tmp.id }).expect(201);
  r = await api().delete(`/api/cart/items/${tmp.id}`).set(auth).expect(200);
  assert.equal(r.body.items.length, 2);
});

test('wishlist add/list/remove', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  await api().post(`/api/wishlist/${state.banana.id}`).set(auth).expect(201);
  const l = await api().get('/api/wishlist').set(auth).expect(200);
  assert.equal(l.body[0].id, state.banana.id);
  await api().delete(`/api/wishlist/${state.banana.id}`).set(auth).expect(200);
  assert.equal((await api().get('/api/wishlist').set(auth)).body.length, 0);
});

test('checkout validates, rejects unconfigured card payments, creates COD order', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  const form = { fullName: 'Test Shopper', phone: '03001112233', email: 'shopper@example.com',
    address: 'House 1, Street 2, Gulberg III', city: 'Lahore', paymentMethod: 'cod', saveAddress: true };
  await api().post('/api/orders').set(auth).send({ ...form, phone: '123' }).expect(422);
  const card = await api().post('/api/orders').set(auth).send({ ...form, paymentMethod: 'card' }).expect(400);
  assert.match(card.body.message, /not available/);
  const stockBefore = (await pool.query('SELECT stock FROM products WHERE id = $1', [state.rice.id])).rows[0].stock;
  const r = await api().post('/api/orders').set(auth).send(form).expect(201);
  assert.match(r.body.orderCode, /^GFM-\d{6}-[A-F0-9]{6}$/);
  assert.equal(r.body.total, 4718);
  state.orderCode = r.body.orderCode;
  const stockAfter = (await pool.query('SELECT stock FROM products WHERE id = $1', [state.rice.id])).rows[0].stock;
  assert.equal(stockAfter, stockBefore - 2);
  const cart = await api().get('/api/cart').set(auth).expect(200);
  assert.equal(cart.body.items.length, 0);
  await api().post('/api/orders').set(auth).send(form).expect(400); // empty cart
  const addresses = await api().get('/api/auth/me/addresses').set(auth).expect(200);
  assert.equal(addresses.body.length, 1);
});

test('order history and detail with status tracking and payment record', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  const list = await api().get('/api/orders').set(auth).expect(200);
  assert.equal(list.body.length, 1);
  const d = await api().get(`/api/orders/${state.orderCode}`).set(auth).expect(200);
  assert.equal(d.body.status, 'Pending');
  assert.equal(d.body.items.length, 2);
  assert.equal(d.body.history[0].status, 'Pending');
  assert.equal(d.body.payment.method, 'cod');
  assert.equal(d.body.payment.status, 'Pending');
  state.orderId = d.body.id;
});

test('customer can review a product', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  await api().post(`/api/products/${state.banana.id}/reviews`).set(auth).send({ rating: 9, comment: 'x' }).expect(422);
  await api().post(`/api/products/${state.banana.id}/reviews`).set(auth).send({ rating: 5, comment: 'Lovely bananas!' }).expect(201);
});

test('admin login and protected admin routes', async () => {
  await api().get('/api/admin/stats').expect(401);
  await api().get('/api/admin/stats').set('Authorization', `Bearer ${state.token}`).expect(401); // customer token rejected
  await api().post('/api/admin/auth/login').send({ email: 'admin@freshmart.pk', password: 'nope' }).expect(401);
  const r = await api().post('/api/admin/auth/login').send({ email: 'admin@freshmart.pk', password: 'Admin@12345' }).expect(200);
  state.admin = { Authorization: `Bearer ${r.body.token}` };
});

test('admin dashboard stats come from database rows', async () => {
  const r = await api().get('/api/admin/stats').set(state.admin).expect(200);
  const { rows } = await pool.query(`SELECT COUNT(*)::int n, SUM(total) FILTER (WHERE status <> 'Cancelled') s FROM orders`);
  assert.equal(r.body.totals.total_orders, rows[0].n);
  assert.equal(r.body.totals.total_sales, rows[0].s);
  assert.equal(r.body.totals.total_products, 48);
  assert.equal(r.body.revenueByDay.length, 30);
  assert.equal(r.body.ordersByStatus.length, 6);
  assert.ok(r.body.topProducts.length > 0);
});

test('admin product CRUD and inventory update', async () => {
  const cats = await api().get('/api/admin/categories').set(state.admin).expect(200);
  const body = { name: 'Organic Strawberries', categoryId: cats.body[0].id, description: 'Sweet organic strawberries.',
    unit: '250 g', price: 600, discountPrice: 550, stock: 25, imageUrl: 'https://images.unsplash.com/photo-1601004890684-d8cbf643f5f2' };
  await api().post('/api/admin/products').set(state.admin).send({ ...body, discountPrice: 700 }).expect(422);
  const c = await api().post('/api/admin/products').set(state.admin).send(body).expect(201);
  assert.equal(c.body.slug, 'organic-strawberries');
  const u = await api().put(`/api/admin/products/${c.body.id}`).set(state.admin).send({ ...body, price: 650 }).expect(200);
  assert.equal(u.body.price, 650);
  const s = await api().patch(`/api/admin/products/${c.body.id}/stock`).set(state.admin).send({ stock: 5 }).expect(200);
  assert.equal(s.body.stock, 5);
  await api().get('/api/products/organic-strawberries').expect(200);
  await api().delete(`/api/admin/products/${c.body.id}`).set(state.admin).expect(204);
  await api().get('/api/products/organic-strawberries').expect(404);
});

test('admin category management', async () => {
  const c = await api().post('/api/admin/categories').set(state.admin).send({ name: 'Baby Care' }).expect(201);
  await api().post('/api/admin/categories').set(state.admin).send({ name: 'Baby Care' }).expect(409);
  await api().put(`/api/admin/categories/${c.body.id}`).set(state.admin).send({ name: 'Baby & Kids' }).expect(200);
  await api().delete(`/api/admin/categories/${c.body.id}`).set(state.admin).expect(204);
  const fruits = (await api().get('/api/admin/categories').set(state.admin)).body.find((x) => x.slug === 'fruits');
  await api().delete(`/api/admin/categories/${fruits.id}`).set(state.admin).expect(409);
});

test('admin order status workflow, delivery marks COD paid', async () => {
  const list = await api().get('/api/admin/orders?status=Pending').set(state.admin).expect(200);
  assert.ok(list.body.items.some((o) => o.order_code === state.orderCode));
  await api().patch(`/api/admin/orders/${state.orderId}/status`).set(state.admin).send({ status: 'Delivered' }).expect(409);
  for (const status of ['Confirmed', 'Processing', 'Shipped', 'Delivered']) {
    await api().patch(`/api/admin/orders/${state.orderId}/status`).set(state.admin).send({ status }).expect(200);
  }
  const d = await api().get(`/api/orders/${state.orderCode}`).set({ Authorization: `Bearer ${state.token}` }).expect(200);
  assert.equal(d.body.status, 'Delivered');
  assert.equal(d.body.history.length, 5);
  assert.equal(d.body.payment.status, 'Paid');
  await api().post(`/api/orders/${state.orderCode}/cancel`).set({ Authorization: `Bearer ${state.token}` }).expect(409);
});

test('customer cancellation restocks items', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  await api().post('/api/cart/items').set(auth).send({ productId: state.banana.id, quantity: 4 }).expect(201);
  const before = (await pool.query('SELECT stock FROM products WHERE id = $1', [state.banana.id])).rows[0].stock;
  const o = await api().post('/api/orders').set(auth).send({ fullName: 'Test Shopper', phone: '03001112233',
    email: 'shopper@example.com', address: 'House 1, Street 2, Gulberg III', city: 'Lahore', paymentMethod: 'cod' }).expect(201);
  const r = await api().post(`/api/orders/${o.body.orderCode}/cancel`).set(auth).expect(200);
  assert.equal(r.body.status, 'Cancelled');
  const afterStock = (await pool.query('SELECT stock FROM products WHERE id = $1', [state.banana.id])).rows[0].stock;
  assert.equal(afterStock, before);
});

test('admin customers list and detail', async () => {
  const l = await api().get('/api/admin/customers').set(state.admin).expect(200);
  const me = l.body.find((c) => c.email === 'shopper@example.com');
  assert.equal(me.order_count, 2);
  const d = await api().get(`/api/admin/customers/${me.id}`).set(state.admin).expect(200);
  assert.equal(d.body.orders.length, 2);
});

test('contact form, newsletter and testimonials', async () => {
  await api().post('/api/contact').send({ name: 'A', email: 'x' }).expect(422);
  await api().post('/api/contact').send({ name: 'Ali', email: 'ali@example.com', subject: 'Delivery',
    message: 'Do you deliver to Bahria Town?' }).expect(201);
  const m = await api().get('/api/admin/messages').set(state.admin).expect(200);
  assert.equal(m.body.length, 1);
  await api().post('/api/newsletter').send({ email: 'news@example.com' }).expect(201);
  await api().post('/api/newsletter').send({ email: 'news@example.com' }).expect(200);
  const t = await api().get('/api/testimonials').expect(200);
  assert.ok(t.body.length > 0);
});

test('password change requires current password', async () => {
  const auth = { Authorization: `Bearer ${state.token}` };
  await api().put('/api/auth/me/password').set(auth).send({ currentPassword: 'bad', newPassword: 'Newpass@123' }).expect(400);
  await api().put('/api/auth/me/password').set(auth).send({ currentPassword: 'Shopper@123', newPassword: 'Newpass@123' }).expect(200);
  await api().post('/api/auth/login').send({ email: 'shopper@example.com', password: 'Newpass@123' }).expect(200);
});

test('unknown API routes return JSON 404', async () => {
  const r = await api().get('/api/nope').expect(404);
  assert.match(r.body.message, /Route not found/);
});
