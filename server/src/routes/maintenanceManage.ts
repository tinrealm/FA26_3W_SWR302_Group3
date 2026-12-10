import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 2 (Teammate 1 - Manager / Storekeeper Flow)
 * TODO: Implement Maintenance Logs management:
 *  - GET /api/maintenance
 *  - POST /api/maintenance
 *  - PATCH /api/maintenance/:id (update cost/status; when COMPLETED -> set equipment AVAILABLE + GOOD)
 */
const router = Router();

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Quản lý bảo trì thuộc Phần 2 (chưa triển khai).',
  });
});

export default router;
