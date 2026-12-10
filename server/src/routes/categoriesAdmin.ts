import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 3 (Teammate 2 - Admin / Club President Flow)
 * TODO: Implement Categories CRUD:
 *  - POST /api/categories
 *  - PUT /api/categories/:id
 *  - DELETE /api/categories/:id
 */
const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Quản lý danh mục (Thêm/Sửa/Xóa) thuộc Phần 3 (chưa triển khai).',
  });
});

export default router;
