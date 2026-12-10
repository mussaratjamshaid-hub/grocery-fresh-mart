import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { body, param } from 'express-validator';
import { query } from '../config/db.js';
import { requireUser, signToken } from '../middleware/auth.js';
import { validate, PASSWORD_RULE, PASSWORD_MESSAGE, PK_PHONE, PHONE_MESSAGE } from '../middleware/validate.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
const USER_FIELDS = 'id, name, email, phone, created_at';

const nameRule = () => body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters');
const phoneRule = () => body('phone').optional({ values: 'falsy' }).trim().matches(PK_PHONE).withMessage(PHONE_MESSAGE);

router.post(
  '/register',
  nameRule(),
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  phoneRule(),
  body('password').matches(PASSWORD_RULE).withMessage(PASSWORD_MESSAGE),
  validate,
  async (req, res) => {
    const { name, email, phone, password } = req.body;
    const exists = await query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rowCount) throw new HttpError(409, 'An account with this email already exists');
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query(
      `INSERT INTO users (name, email, phone, password_hash) VALUES ($1,$2,$3,$4) RETURNING ${USER_FIELDS}`,
      [name, email, phone || null, hash],
    );
    const user = rows[0];
    res.status(201).json({ user, token: signToken({ sub: user.id, type: 'user' }) });
  },
);

router.post(
  '/login',
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
  async (req, res) => {
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [req.body.email]);
    const user = rows[0];
    const ok = user && user.is_active && (await bcrypt.compare(req.body.password, user.password_hash));
    if (!ok) throw new HttpError(401, 'Incorrect email or password');
    const { password_hash: _ph, is_active: _a, updated_at: _u, ...safe } = user;
    res.json({ user: safe, token: signToken({ sub: user.id, type: 'user' }) });
  },
);

router.get('/me', requireUser, async (req, res) => {
  const { rows } = await query(`SELECT ${USER_FIELDS} FROM users WHERE id = $1 AND is_active`, [req.user.id]);
  if (!rows[0]) throw new HttpError(401, 'Account not found');
  res.json(rows[0]);
});

router.put('/me', requireUser, nameRule(), phoneRule(), validate, async (req, res) => {
  const { rows } = await query(
    `UPDATE users SET name = $1, phone = $2, updated_at = NOW() WHERE id = $3 RETURNING ${USER_FIELDS}`,
    [req.body.name, req.body.phone || null, req.user.id],
  );
  res.json(rows[0]);
});

router.put(
  '/me/password',
  requireUser,
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword').matches(PASSWORD_RULE).withMessage(PASSWORD_MESSAGE),
  validate,
  async (req, res) => {
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(req.body.currentPassword, rows[0].password_hash))) {
      throw new HttpError(400, 'Current password is incorrect');
    }
    const hash = await bcrypt.hash(req.body.newPassword, 12);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [hash, req.user.id]);
    res.json({ message: 'Password updated successfully' });
  },
);

// ---- Saved addresses ----
router.get('/me/addresses', requireUser, async (req, res) => {
  const { rows } = await query('SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC', [req.user.id]);
  res.json(rows);
});

router.delete('/me/addresses/:id', requireUser, param('id').isInt().toInt(), validate, async (req, res) => {
  const r = await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  if (!r.rowCount) throw new HttpError(404, 'Address not found');
  res.status(204).end();
});

export default router;
