import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { auth, role, validate, idParams, fail } from '../middleware/security.js';
import { transaction, problem } from '../transaction.js';

const router = Router();
const params = validate(idParams, 'params');
const query = validate(z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12)
}), 'query');
const review = z.object({
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(1).max(1000)
}).strict();
const body = validate(review);
const fields = 'id, product_id, rating, text, created_at, updated_at';

async function productExists(db, id) {
  if (!(await db.query('SELECT id FROM products WHERE id=$1', [id])).rowCount)
    problem(404, 'Товар не найден');
}

// Public read: no buyer IDs, email or address. Single statement for consistent
// pagination and aggregate even when the requested page is empty.
router.get('/products/:id/reviews', params, query, async (req, res) => {
  const { id } = req.valid.params;
  const { page, limit } = req.valid.query;
  const { rows: [result] } = await pool.query(`
    SELECT p.id,
      (SELECT count(*)::int FROM reviews WHERE product_id=p.id) AS count,
      (SELECT round(avg(rating),1)::float8 FROM reviews WHERE product_id=p.id) AS average,
      COALESCE((SELECT json_agg(x ORDER BY x.id DESC) FROM (
        SELECT r.id,r.rating,r.text,r.created_at,r.updated_at,u.name AS author
        FROM reviews r JOIN users u ON u.id=r.buyer_id WHERE r.product_id=p.id
        ORDER BY r.id DESC LIMIT $2 OFFSET $3
      ) x), '[]'::json) AS items
    FROM products p WHERE p.id=$1`, [id, limit, (page - 1) * limit]);
  if (!result) return fail(res, 404, 'Товар не найден');
  res.json({ average: result.average, count: result.count, items: result.items, page, limit });
});

router.get('/products/:id/reviews/me', auth, role('buyer'), params, async (req, res) => {
  const { id } = req.valid.params;
  await productExists(pool, id);
  const { rows: [result] } = await pool.query(`
    SELECT EXISTS (SELECT 1 FROM orders o JOIN order_items i ON i.order_id=o.id
      WHERE o.buyer_id=$1 AND i.product_id=$2 AND o.status <> 'cancelled') AS eligible,
      (SELECT row_to_json(r) FROM (SELECT ${fields} FROM reviews
        WHERE buyer_id=$1 AND product_id=$2) r) AS own`, [req.user.id, id]);
  res.json({ eligible: result.eligible, own: result.own });
});

router.post('/products/:id/reviews', auth, role('buyer'), params, body, async (req, res) => {
  const { id } = req.valid.params;
  const { rating, text } = req.body;
  try {
    const created = await transaction(async client => {
      await productExists(client, id);
      // Lock the qualifying order so cancellation cannot interleave with creation.
      const purchase = await client.query(`
        SELECT o.id FROM orders o JOIN order_items i ON i.order_id=o.id
        WHERE o.buyer_id=$1 AND i.product_id=$2 AND o.status <> 'cancelled'
        ORDER BY o.id LIMIT 1 FOR SHARE OF o`, [req.user.id, id]);
      if (!purchase.rowCount) problem(403, 'Отзыв доступен после покупки товара');
      const { rows: [saved] } = await client.query(`
        INSERT INTO reviews(product_id,buyer_id,rating,text) VALUES($1,$2,$3,$4)
        RETURNING ${fields}`, [id, req.user.id, rating, text]);
      return saved;
    });
    res.status(201).json(created);
  } catch (error) {
    if (error.code === '23505') return fail(res, 409, 'Вы уже оставили отзыв на этот товар');
    throw error;
  }
});

router.patch('/reviews/:id', auth, role('buyer'), params, body, async (req, res) => {
  const { rows: [saved] } = await pool.query(`
    UPDATE reviews SET rating=$1,text=$2,updated_at=now()
    WHERE id=$3 AND buyer_id=$4 RETURNING ${fields}`,
    [req.body.rating, req.body.text, req.valid.params.id, req.user.id]);
  if (!saved) return fail(res, 404, 'Отзыв не найден');
  res.json(saved);
});

router.delete('/reviews/:id', auth, role('buyer'), params, async (req, res) => {
  const result = await pool.query('DELETE FROM reviews WHERE id=$1 AND buyer_id=$2',
    [req.valid.params.id, req.user.id]);
  if (!result.rowCount) return fail(res, 404, 'Отзыв не найден');
  res.status(204).end();
});
export default router;
