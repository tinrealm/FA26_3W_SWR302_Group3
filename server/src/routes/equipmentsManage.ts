import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middleware/auth';

/**
 * PART 2 (Teammate 1 - Manager / Storekeeper Flow)
 * TODO: Implement Equipment Inventory CRUD:
 *  - POST /api/equipments
 *  - PUT /api/equipments/:id
 *  - DELETE /api/equipments/:id
 */
const router = Router();

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.use((_req, res) => {
  res.status(501).json({
    message: 'Tính năng Quản lý kho thiết bị (Thêm/Sửa/Xóa) thuộc Phần 2 (chưa triển khai).',
  });
});

export default router;
