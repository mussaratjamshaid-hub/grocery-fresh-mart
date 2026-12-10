import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export const signToken = (payload) => jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

function readToken(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }
}

/** Requires a logged-in customer. Sets req.user = { id }. */
export function requireUser(req, _res, next) {
  const payload = readToken(req);
  if (!payload || payload.type !== 'user') return next(new HttpError(401, 'Please log in to continue'));
  req.user = { id: payload.sub };
  next();
}

/** Requires a logged-in admin. Sets req.admin = { id, role }. */
export function requireAdmin(req, _res, next) {
  const payload = readToken(req);
  if (!payload || payload.type !== 'admin') return next(new HttpError(401, 'Admin authentication required'));
  req.admin = { id: payload.sub, role: payload.role };
  next();
}
