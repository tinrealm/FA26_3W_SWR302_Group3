import { Router } from 'express';
import { db, syncOverdueRequests } from '../db/database';
import { resetAndSeedDemoData } from '../db/seed';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { attachDetailsToRequests } from '../services/borrowService';
import { AuthUser } from '../types';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/summary', (_req, res) => {
  syncOverdueRequests();

  const equipmentRow = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN availability_status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available,
         SUM(CASE WHEN availability_status = 'BORROWED' THEN 1 ELSE 0 END) AS borrowed,
         SUM(CASE WHEN availability_status = 'MAINTENANCE' THEN 1 ELSE 0 END) AS maintenance
       FROM equipments`
    )
    .get() as { total: number; available: number | null; borrowed: number | null; maintenance: number | null };

  const requestRows = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved,
         SUM(CASE WHEN status = 'BORROWED' THEN 1 ELSE 0 END) AS borrowed,
         SUM(CASE WHEN status = 'OVERDUE' THEN 1 ELSE 0 END) AS overdue
       FROM borrow_requests`
    )
    .get() as { pending: number | null; approved: number | null; borrowed: number | null; overdue: number | null };

  const topEquipments = db
    .prepare(
      `SELECT e.id, e.asset_code, e.name, COUNT(*) AS borrow_count
       FROM borrow_details bd
       JOIN borrow_requests br ON br.id = bd.request_id
       JOIN equipments e ON e.id = bd.equipment_id
       WHERE br.status NOT IN ('REJECTED', 'CANCELLED')
       GROUP BY e.id
       ORDER BY borrow_count DESC, e.asset_code ASC
       LIMIT 5`
    )
    .all();

  const overdueRows = db
    .prepare(
      `SELECT
         br.id, br.user_id, br.approved_by, br.purpose, br.borrow_date,
         br.expected_return_date, br.actual_return_date, br.status, br.reject_reason,
         br.created_at, u.full_name AS borrower_name, u.student_code,
         approver.full_name AS approver_name
       FROM borrow_requests br
       JOIN users u ON u.id = br.user_id
       LEFT JOIN users approver ON approver.id = br.approved_by
       WHERE br.status = 'OVERDUE'
       ORDER BY datetime(br.expected_return_date) ASC`
    )
    .all() as Array<{ id: number } & Partial<AuthUser>>;

  const damageHistory = db
    .prepare(
      `SELECT u.id AS user_id, u.student_code, u.full_name, COUNT(*) AS incident_count
       FROM (
         SELECT br.user_id
         FROM borrow_details bd
         JOIN borrow_requests br ON br.id = bd.request_id
         WHERE bd.condition_after IS NOT NULL
           AND (
             upper(bd.condition_after) LIKE '%BROKEN%'
             OR upper(bd.condition_after) LIKE '%DAMAGE%'
             OR bd.condition_after LIKE '%hỏng%'
             OR bd.condition_after LIKE '%hư%'
             OR bd.condition_after LIKE '%vỡ%'
             OR bd.condition_after LIKE '%bể%'
             OR bd.condition_after LIKE '%mất%'
             OR bd.condition_after LIKE '%đứt%'
             OR bd.condition_after LIKE '%lỗi%'
           )
         UNION ALL
         SELECT user_id
         FROM borrow_requests
         WHERE status = 'OVERDUE'
       ) incidents
       JOIN users u ON u.id = incidents.user_id
       GROUP BY u.id, u.student_code, u.full_name
       ORDER BY incident_count DESC, u.full_name ASC`
    )
    .all();

  res.json({
    equipmentStats: {
      total: equipmentRow.total,
      available: equipmentRow.available ?? 0,
      borrowed: equipmentRow.borrowed ?? 0,
      maintenance: equipmentRow.maintenance ?? 0,
    },
    requestStats: {
      pending: requestRows.pending ?? 0,
      approved: requestRows.approved ?? 0,
      borrowed: requestRows.borrowed ?? 0,
      overdue: requestRows.overdue ?? 0,
    },
    topEquipments,
    overdueRequests: attachDetailsToRequests(overdueRows),
    damageHistory,
  });
});

router.post('/reset-demo', (_req, res) => {
  resetAndSeedDemoData();
  res.json({ message: 'Đã khôi phục dữ liệu demo.' });
});

export default router;
