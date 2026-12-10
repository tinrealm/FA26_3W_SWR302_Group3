import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 2 (Teammate 1 - Manager / Storekeeper Flow)
 * TODO: Implement:
 *  - GET /api/requests (list all borrow requests, OVERDUE first)
 *  - PATCH /api/requests/:id/approve (re-check conflict -> APPROVED)
 *  - PATCH /api/requests/:id/reject (require reject_reason -> REJECTED)
 *  - PATCH /api/requests/:id/checkout (transaction: update condition_before + BORROWED)
 *  - PATCH /api/requests/:id/checkin (transaction: inspect items -> AVAILABLE or MAINTENANCE + auto maintenance_logs)
 */
const router = Router();

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Duyệt phiếu / Check-out / Check-in thuộc Phần 2 (chưa triển khai).',
  });
});

export default router;
