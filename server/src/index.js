import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { initDatabase } from './db/init.js';

async function start() {
  // Creates tables and seed data on first boot; a no-op afterwards.
  if (process.env.AUTO_MIGRATE !== 'false') await initDatabase();
  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Grocery Fresh Mart API running on port ${env.port} (${env.isProd ? 'production' : 'development'})`);
  });
  const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
