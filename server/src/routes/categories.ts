import { Router } from 'express';
import { db } from '../db/database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, (_req, res) => {
  const categories = db
    .prepare(
      `SELECT
         c.id,
         c.name,
         c.description,
         COUNT(e.id) AS equipment_count,
         SUM(CASE WHEN e.availability_status = 'AVAILABLE' AND e.condition_status != 'BROKEN' THEN 1 ELSE 0 END) AS available_count
       FROM categories c
       LEFT JOIN equipments e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    )
    .all();

  res.json({ categories });
});

export default router;
