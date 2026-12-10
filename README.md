# 🥬 Grocery Fresh Mart

Grocery Fresh Mart is a full-stack online grocery store. It has a React storefront, a REST API built with Node.js and Express, a PostgreSQL database and a separate admin dashboard.

> Web Technologies project. Prices are in PKR. Cash on Delivery works. Card payment is **not** integrated: the code has a provider interface ready for a gateway, and the option is turned off in the UI until one is configured.

---

## Features

**Storefront:** announcement bar, live search with suggestions, 12 categories, 48 products with real photos, best sellers, fresh arrivals, offers, testimonials taken from real reviews, a newsletter sign-up, and About and Contact pages (validated contact form and Google map).

**Shopping:** add and remove items, change quantities, and see the subtotal, discount, delivery fee and grand total. Delivery is free over Rs. 3,000. You can filter by category, price, on-sale and in-stock, and sort by price, best selling, rating or discount. There are also product pages with reviews, a wishlist, and a **persistent cart**: guests keep it in localStorage, logged-in users keep it in the database, and a guest cart merges into the account on login.

**Accounts:** register and log in with a JWT and bcrypt (12 rounds). Passwords need 8+ characters with an uppercase letter, a lowercase letter and a number. Customers can edit their profile, change their password, save addresses, view order history and track orders. Customer pages are protected.

**Checkout and orders:** prices are recalculated on the server. Stock is checked and decremented inside a transaction with row locks. Each order gets a unique ID such as `GFM-261208-7KQ2XD` and creates a payment record and a status history. Statuses run Pending → Confirmed → Processing → Shipped → Delivered, or Cancelled, which puts the stock back.

**Admin dashboard** (`/admin`):
- **Analytics:** live database stats (total sales, orders, customers and products), a 30-day revenue chart, orders by status, top products, sales by category, recent orders and low stock.
- **Catalogue:** product add, edit and delete, inline stock updates, and category management.
- **Orders and customers:** order management with enforced status transitions, customer details with account suspension, and the contact-message inbox.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Vite 6, Tailwind CSS 3, Lucide icons, Recharts |
| Backend | Node.js 18+, Express 5, express-validator, helmet, CORS, rate limiting, compression |
| Database | PostgreSQL 14+ (`pg` driver, plain SQL, constraints and foreign keys) |
| Auth | JWT (separate customer and admin tokens), bcryptjs |
| Tests | Node test runner and Supertest (API, 22 tests), Playwright (browser end-to-end) |

## Project structure

```
grocery-fresh-mart/
├── client/                    React frontend (Vite)
│   ├── src/
│   │   ├── api/client.js      fetch wrapper, JWT handling
│   │   ├── context/           Auth, Cart, Wishlist, Toast, AdminAuth
│   │   ├── components/        layout/ (Header, Footer, CartDrawer), product/, ui/
│   │   ├── pages/             Home, Shop, ProductDetail, Cart, Checkout, Auth, About, Contact…
│   │   │   ├── account/       Profile, Orders, OrderDetail (tracking)
│   │   │   └── admin/         Dashboard, Products, Categories, Orders, Customers, Messages
│   │   └── utils/
│   └── .env.example
├── server/                    Express REST API
│   ├── src/
│   │   ├── config/            env + PostgreSQL pool
│   │   ├── db/                schema.sql, seedData.js, init.js (migrate + seed)
│   │   ├── middleware/        auth, validation, errors
│   │   ├── routes/            auth, products, categories, cart, wishlist, orders, admin, contact
│   │   ├── services/          catalog, cart, pricing, payments (gateway-ready)
│   │   ├── app.js / index.js
│   ├── tests/api.test.js
│   └── .env.example
├── render.yaml                one-click Render deployment (web service + Postgres)
├── Dockerfile, docker-compose.yml
└── package.json               root build/start scripts
```

## Database

There are 12 required tables: `users`, `admins`, `categories`, `products`, `carts`, `cart_items`, `wishlist`, `orders`, `order_items`, `payments`, `reviews` and `addresses`. Three supporting tables add to them: `order_status_history`, `contact_messages` and `newsletter_subscribers`. Constraints include:
- primary keys, foreign keys and unique keys
- checks that stock is never negative, a discount is below the price, ratings are 1–5 and status values are valid

The schema lives in `server/src/db/schema.sql`.

---

## Running locally

**Requirements:** Node.js 18+ and PostgreSQL 14+.

```bash
# 1. Create the database
createdb grocery_fresh_mart            # or: psql -c "CREATE DATABASE grocery_fresh_mart;"

# 2. Configure the API
cp server/.env.example server/.env     # edit DATABASE_URL if your postgres password differs

# 3. Install everything
npm run install:all

# 4. Create tables + seed products, admin and demo data
npm run db:init                        # (the server also does this automatically on start)

# 5. Run (two terminals)
npm run dev:server                     # API  → http://localhost:5000
npm run dev:client                     # site → http://localhost:5173  (proxies /api to :5000)
```

To start again with fresh data, run `npm run db:reset`.

### Logins

| Role | Where | Email | Password |
|---|---|---|---|
| Admin | `/admin/login` | `admin@freshmart.pk` | `Admin@12345` (set by `ADMIN_PASSWORD`) |
| Demo customer | `/login` | `customer@freshmart.pk` | `Customer@123` |

The admin account is created on first start from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. **Use a strong password in production.** To skip the demo customers and orders, set `SEED_DEMO_DATA=false`.

## Testing

```bash
# API tests against a real PostgreSQL database (uses a separate test DB, reset each run)
createdb grocery_fresh_mart_test
npm test
```

The tests cover the catalogue, search, filters and sorting; registration, login and password hashing; the cart (including merge and stock limits); the wishlist; checkout (validation, rejecting card payment, stock deduction); order tracking; reviews; admin auth; dashboard figures matching the database; product and category CRUD; the order status workflow; restocking on cancellation; and the contact form and newsletter.

**Manual checklist:** register → add items as a guest → log in (the cart merges) → checkout with Cash on Delivery → see the confirmation and order ID → log in as admin → move the order to Shipped → the customer's tracking timeline updates.

## Production build

```bash
npm run build      # installs deps and builds client/dist
NODE_ENV=production SERVE_CLIENT=true JWT_SECRET=... DATABASE_URL=... npm start
```

With `SERVE_CLIENT=true`, Express serves the React app and the API from one URL.

---

## Deploying online

### Option A: Render (recommended, free tier, one click)
1. Push this folder to a new GitHub repository.
2. On [render.com](https://render.com), choose **New → Blueprint** and select the repository. `render.yaml` creates the PostgreSQL database and the web service.
3. When prompted, enter a strong `ADMIN_PASSWORD`. `JWT_SECRET` is generated automatically.
4. Wait for the build to finish (about 3–5 minutes). Open `https://<your-service>.onrender.com/api/health`; it should show `"database":"connected"`. Then open the site itself.

Tables and seed data are created automatically on first boot. On the free plan the service sleeps after inactivity, so the first request can take about 30 seconds. Render's free Postgres databases expire after a limited period, so use a paid plan or an external database (Neon or Supabase) to keep data long-term.

### Option B: Railway / any Node host + Neon or Supabase Postgres
- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Environment:** `NODE_ENV=production`, `SERVE_CLIENT=true`, `DATABASE_URL=<postgres url>`, `DATABASE_SSL=true`, `JWT_SECRET=<48+ random chars>`, `ADMIN_PASSWORD=<strong>`, `CLIENT_URL=<your site URL>`

### Option C: Separate frontend (Vercel/Netlify) and API (Render/Railway)
- **API:** deploy `server/` with `SERVE_CLIENT=false` and `CLIENT_URL=https://your-frontend.vercel.app`.
- **Frontend:** deploy `client/` (build `npm run build`, output `dist`) with `VITE_API_URL=https://your-api.onrender.com`. `client/vercel.json` handles SPA routing.

### Option D: Docker
```bash
docker compose up --build      # app + Postgres → http://localhost:5000
```

## Environment variables

See `server/.env.example` and `client/.env.example`. All secrets come from the environment and nothing sensitive is committed.

## Security notes
- Passwords are hashed with bcrypt and never returned by the API.
- Customer and admin JWTs are separate token types; a customer token cannot reach `/api/admin`.
- All SQL is parameterised. Input is validated on both client and server, and prices and totals are always computed on the server.
- Helmet sets security headers with a CSP. Login and register are rate-limited, CORS is restricted by allow-list, and JSON bodies are size-limited.

## Enabling card payments later
Implement `createPayment` for the `card` provider in `server/src/services/payments.js`. It should create a gateway session (JazzCash, Easypaisa, PayFast or Stripe), store `transaction_ref`, and confirm through a webhook. Then set `CARD_PAYMENTS_ENABLED=true`. Until then, the app never simulates a card payment.

## Image credits
Product and banner photography comes from [Unsplash](https://unsplash.com) under the Unsplash License. If an image ever fails to load, the site shows a branded placeholder instead of a broken image.
