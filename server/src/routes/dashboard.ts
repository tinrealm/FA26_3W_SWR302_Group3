import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 3 (Teammate 2 - Admin / Club President Flow)
 * TODO: Implement Analytics Dashboard & Demo Reset:
 *  - GET /api/dashboard/summary
 *  - POST /api/dashboard/reset-demo (optional convenience using resetAndSeedDemoData)
 */
const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Dashboard thống kê thuộc Phần 3 (chưa triển khai).',
  });
});

export default router;
