import { validationResult } from 'express-validator';

/** Runs after express-validator chains; responds 422 with field errors if any failed. */
export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = {};
  for (const e of result.array()) {
    if (e.type === 'field' && !errors[e.path]) errors[e.path] = e.msg;
  }
  return res.status(422).json({ message: Object.values(errors)[0] || 'Invalid input', errors });
}

export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
export const PASSWORD_MESSAGE = 'Password must be 8+ characters with an uppercase letter, a lowercase letter and a number';
export const PK_PHONE = /^(\+92|0)3\d{9}$/;
export const PHONE_MESSAGE = 'Enter a valid Pakistani mobile number, e.g. 03001234567';
