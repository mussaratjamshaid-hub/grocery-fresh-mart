import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const jwtSecret = process.env.JWT_SECRET || (isProd ? undefined : 'dev-only-secret-change-me');
if (!jwtSecret) throw new Error('JWT_SECRET must be set in production');
if (isProd && jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters in production');

export const env = {
  isProd,
  port: Number(process.env.PORT || 5000),
  databaseUrl: required('DATABASE_URL', isProd ? undefined : 'postgres://postgres:postgres@localhost:5432/grocery_fresh_mart'),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  serveClient: process.env.SERVE_CLIENT === 'true',
  adminName: process.env.ADMIN_NAME || 'Store Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@freshmart.pk',
  adminPassword: process.env.ADMIN_PASSWORD || (isProd ? undefined : 'Admin@12345'),
  seedDemoData: process.env.SEED_DEMO_DATA !== 'false',
  freeDeliveryThreshold: Number(process.env.FREE_DELIVERY_THRESHOLD || 3000),
  deliveryFee: Number(process.env.DELIVERY_FEE || 150),
};
