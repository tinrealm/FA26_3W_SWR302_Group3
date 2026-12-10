import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 3 (Teammate 2 - Admin / Club President Flow)
 * TODO: Implement Users & Roles management:
 *  - GET /api/users
 *  - POST /api/users
 *  - PATCH /api/users/:id/role
 *  - PATCH /api/users/:id/status
 */
const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Quản lý người dùng & phân quyền thuộc Phần 3 (chưa triển khai).',
  });
});

export default router;
