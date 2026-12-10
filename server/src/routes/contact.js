import { Router } from 'express';
import { body } from 'express-validator';
import { query } from '../config/db.js';
import { validate, PK_PHONE, PHONE_MESSAGE } from '../middleware/validate.js';

const router = Router();

router.post(
  '/contact',
  body('name').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter your name'),
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('phone').optional({ values: 'falsy' }).trim().matches(PK_PHONE).withMessage(PHONE_MESSAGE),
  body('subject').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Subject must be 3–150 characters'),
  body('message').isString().trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be 10–2000 characters'),
  validate,
  async (req, res) => {
    const { name, email, phone, subject, message } = req.body;
    await query('INSERT INTO contact_messages (name, email, phone, subject, message) VALUES ($1,$2,$3,$4,$5)',
      [name, email, phone || null, subject, message]);
    res.status(201).json({ message: 'Thank you! Our team will get back to you within 24 hours.' });
  },
);

router.post(
  '/newsletter',
  body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  validate,
  async (req, res) => {
    const r = await query('INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING', [req.body.email]);
    res.status(r.rowCount ? 201 : 200).json({
      message: r.rowCount ? 'You are subscribed! Watch your inbox for fresh deals.' : 'You are already subscribed.',
    });
  },
);

// Public testimonials: the latest 5-star reviews from real customers.
router.get('/testimonials', async (_req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name, p.name AS product_name
     FROM reviews r JOIN users u ON u.id = r.user_id JOIN products p ON p.id = r.product_id
     WHERE r.rating >= 4 AND char_length(r.comment) >= 20
     ORDER BY r.rating DESC, r.created_at DESC LIMIT 6`,
  );
  res.json(rows);
});

export default router;
