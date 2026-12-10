import { Router } from 'express';
import { db, syncOverdueRequests } from '../db/database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, (req, res) => {
  syncOverdueRequests();

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (req.query.category_id) {
    const catId = Number(req.query.category_id);
    if (!Number.isNaN(catId) && catId > 0) {
      conditions.push('e.category_id = ?');
      params.push(catId);
    }
  }

  if (req.query.availability_status) {
    conditions.push('e.availability_status = ?');
    params.push(String(req.query.availability_status));
  }

  if (req.query.condition_status) {
    conditions.push('e.condition_status = ?');
    params.push(String(req.query.condition_status));
  }

  if (req.query.search) {
    const keyword = `%${String(req.query.search).trim().toLowerCase()}%`;
    conditions.push('(lower(e.name) LIKE ? OR lower(e.asset_code) LIKE ?)');
    params.push(keyword, keyword);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const equipments = db
    .prepare(
      `SELECT
         e.id,
         e.category_id,
         c.name AS category_name,
         e.asset_code,
         e.name,
         e.image_url,
         e.condition_status,
         e.availability_status,
         (
           SELECT COUNT(*)
           FROM borrow_details bd
           JOIN borrow_requests br ON br.id = bd.request_id
           WHERE bd.equipment_id = e.id
             AND br.status IN ('APPROVED', 'BORROWED', 'OVERDUE')
         ) AS active_bookings_count
       FROM equipments e
       JOIN categories c ON c.id = e.category_id
       ${whereClause}
       ORDER BY e.id ASC`
    )
    .all(...params);

  res.json({ equipments });
});

router.get('/:id/schedule', authenticate, (req, res) => {
  syncOverdueRequests();
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'ID thiết bị không hợp lệ.' });
    return;
  }

  const equipment = db
    .prepare(
      `SELECT e.id, e.asset_code, e.name, e.condition_status, e.availability_status, c.name AS category_name
       FROM equipments e
       JOIN categories c ON c.id = e.category_id
       WHERE e.id = ?`
    )
    .get(id);

  if (!equipment) {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
    return;
  }

  const bookings = db
    .prepare(
      `SELECT
         br.id AS request_id,
         br.status,
         br.borrow_date,
         br.expected_return_date,
         br.purpose,
         u.full_name AS borrower_name
       FROM borrow_details bd
       JOIN borrow_requests br ON br.id = bd.request_id
       JOIN users u ON u.id = br.user_id
       WHERE bd.equipment_id = ?
         AND br.status IN ('APPROVED', 'BORROWED', 'OVERDUE')
       ORDER BY datetime(br.borrow_date) ASC`
    )
    .all(id);

  res.json({ equipment, bookings });
});

export default router;
