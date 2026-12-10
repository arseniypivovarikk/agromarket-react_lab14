import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { pool } from '../db.js';

export const fail = (res, status, error, details) =>
  res.status(status).json({ error, ...(details ? { details } : {}) });

export const validate = (schema, source = 'body') => (req, res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    return fail(res, 400, 'Ошибка валидации', parsed.error.issues.map(i => ({
      field: i.path.join('.'), message: i.message
    })));
  }
  if (source === 'body') req.body = parsed.data;
  else req.valid = { ...req.valid, [source]: parsed.data };
  next();
};

export const idParams = z.object({ id: z.coerce.number().int().positive().max(2147483647) });
export async function auth(req, res, next) {
  let id;
  try {
    const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
    if (!match) throw new Error('Missing token');
    id = idParams.parse({ id: jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub }).id;
  } catch {
    return fail(res, 401, 'Войдите заново');
  }
  const { rows: [user] } = await pool.query('SELECT id,name,email,role FROM users WHERE id=$1', [id]);
  if (!user) return fail(res, 401, 'Войдите заново');
  req.user = user;
  next();
}
export const role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : fail(res, 403, 'Недостаточно прав');
