import { Router } from 'express';
import { db } from '../db/database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/report', authenticate, (req, res) => {
  const equipmentId = Number(req.body?.equipment_id);
  const issueDescription = String(req.body?.issue_description ?? '').trim();

  if (!Number.isInteger(equipmentId) || equipmentId <= 0) {
    res.status(400).json({ message: 'ID thiết bị không hợp lệ.' });
    return;
  }
  if (!issueDescription) {
    res.status(400).json({ message: 'Vui lòng mô tả chi tiết sự cố gặp phải.' });
    return;
  }

  const equipment = db
    .prepare(`SELECT id, asset_code, name FROM equipments WHERE id = ?`)
    .get(equipmentId) as { id: number; asset_code: string; name: string } | undefined;

  if (!equipment) {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
    return;
  }

  if (req.user!.role === 'MEMBER') {
    const activeBorrow = db
      .prepare(
        `SELECT br.id
         FROM borrow_requests br
         JOIN borrow_details bd ON bd.request_id = br.id
         WHERE br.user_id = ?
           AND bd.equipment_id = ?
           AND br.status IN ('BORROWED', 'OVERDUE')
         LIMIT 1`
      )
      .get(req.user!.id, equipmentId);

    if (!activeBorrow) {
      res.status(403).json({
        message: 'Thành viên chỉ có thể báo cáo sự cố cho thiết bị mình đang mượn.',
      });
      return;
    }
  }

  const result = db
    .prepare(
      `INSERT INTO maintenance_logs (equipment_id, reported_by, issue_description, cost, status)
       VALUES (?, ?, ?, 0, 'IN_PROGRESS')`
    )
    .run(equipmentId, req.user!.id, issueDescription);

  res.status(201).json({
    message: 'Đã ghi nhận báo cáo sự cố. Thủ kho sẽ kiểm tra và xử lý.',
    log_id: Number(result.lastInsertRowid),
  });
});

export default router;
