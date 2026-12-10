import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  // PostgreSQL constraint errors -> friendly client errors
  if (err.code === '23505') return res.status(409).json({ message: 'This record already exists' });
  if (err.code === '23503') return res.status(409).json({ message: 'This record is linked to other data and cannot be changed' });
  if (err.code === '23514' || err.code === '22P02') return res.status(422).json({ message: 'Invalid value supplied' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON body' });

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 && env.isProd ? 'Something went wrong. Please try again.' : err.message,
    ...(err.details ? { errors: err.details } : {}),
  });
}
