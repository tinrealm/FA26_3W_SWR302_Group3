import { Router } from 'express';
import { db, runInTransaction, syncOverdueRequests } from '../db/database';
import { authenticate } from '../middleware/auth';
import { attachDetailsToRequests, checkEquipmentConflicts } from '../services/borrowService';

const router = Router();

interface RequestRow {
  id: number;
  user_id: number;
  approved_by: number | null;
  approver_name: string | null;
  borrower_name: string;
  student_code: string;
  purpose: string;
  borrow_date: string;
  expected_return_date: string;
  actual_return_date: string | null;
  status: string;
  reject_reason: string | null;
  created_at: string;
}

router.get('/my', authenticate, (req, res) => {
  syncOverdueRequests();
  const userId = req.user!.id;

  const rows = db
    .prepare(
      `SELECT
         br.*,
         u.full_name AS borrower_name,
         u.student_code,
         ap.full_name AS approver_name
       FROM borrow_requests br
       JOIN users u ON u.id = br.user_id
       LEFT JOIN users ap ON ap.id = br.approved_by
       WHERE br.user_id = ?
       ORDER BY
         CASE br.status WHEN 'OVERDUE' THEN 0 WHEN 'BORROWED' THEN 1 WHEN 'APPROVED' THEN 2 WHEN 'PENDING' THEN 3 ELSE 4 END,
         datetime(br.created_at) DESC,
         br.id DESC`
    )
    .all(userId) as unknown as RequestRow[];

  res.json({ requests: attachDetailsToRequests(rows) });
});

router.post('/', authenticate, (req, res) => {
  const purpose = String(req.body?.purpose ?? '').trim();
  const borrowDateRaw = String(req.body?.borrow_date ?? '').trim();
  const expectedReturnRaw = String(req.body?.expected_return_date ?? '').trim();
  const rawIds = req.body?.equipment_ids;

  if (!purpose) {
    res.status(400).json({ message: 'Vui lòng nhập mục đích sử dụng thiết bị.' });
    return;
  }

  const borrowDate = new Date(borrowDateRaw);
  const expectedReturnDate = new Date(expectedReturnRaw);
  if (Number.isNaN(borrowDate.getTime()) || Number.isNaN(expectedReturnDate.getTime())) {
    res.status(400).json({ message: 'Thời gian mượn và trả không hợp lệ.' });
    return;
  }
  if (expectedReturnDate.getTime() <= borrowDate.getTime()) {
    res.status(400).json({ message: 'Thời gian dự kiến trả phải sau thời gian mượn.' });
    return;
  }

  if (!Array.isArray(rawIds) || rawIds.length === 0) {
    res.status(400).json({ message: 'Vui lòng chọn ít nhất một thiết bị để mượn.' });
    return;
  }

  const equipmentIds = Array.from(
    new Set(rawIds.map((val) => Number(val)).filter((n) => Number.isInteger(n) && n > 0))
  );
  if (equipmentIds.length === 0) {
    res.status(400).json({ message: 'Danh sách thiết bị không hợp lệ.' });
    return;
  }

  const borrowIso = borrowDate.toISOString();
  const returnIso = expectedReturnDate.toISOString();

  const check = checkEquipmentConflicts(equipmentIds, borrowIso, returnIso);
  if (!check.ok) {
    res.status(409).json({
      message: 'Có thiết bị không khả dụng hoặc bị trùng lịch trong khung giờ đã chọn.',
      conflicts: check.conflicts,
    });
    return;
  }

  const createdId = runInTransaction(() => {
    const insertReq = db
      .prepare(
        `INSERT INTO borrow_requests (user_id, purpose, borrow_date, expected_return_date, status)
         VALUES (?, ?, ?, ?, 'PENDING')`
      )
      .run(req.user!.id, purpose, borrowIso, returnIso);

    const requestId = Number(insertReq.lastInsertRowid);
    const insertDetail = db.prepare(
      `INSERT INTO borrow_details (request_id, equipment_id, condition_before)
       VALUES (?, ?, 'Nguyên vẹn, hoạt động tốt')`
    );

    for (const eqId of equipmentIds) {
      insertDetail.run(requestId, eqId);
    }
    return requestId;
  });

  const createdRow = db
    .prepare(
      `SELECT br.*, u.full_name AS borrower_name, u.student_code, NULL AS approver_name
       FROM borrow_requests br
       JOIN users u ON u.id = br.user_id
       WHERE br.id = ?`
    )
    .get(createdId) as unknown as RequestRow;

  res.status(201).json({
    message: 'Tạo phiếu đăng ký mượn thành công.',
    request: attachDetailsToRequests([createdRow])[0],
  });
});

router.patch('/:id/cancel', authenticate, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id, user_id, status FROM borrow_requests WHERE id = ?`)
    .get(id) as { id: number; user_id: number; status: string } | undefined;

  if (!existing) {
    res.status(404).json({ message: 'Không tìm thấy phiếu mượn.' });
    return;
  }
  if (existing.user_id !== req.user!.id) {
    res.status(403).json({ message: 'Bạn chỉ có thể hủy phiếu mượn của chính mình.' });
    return;
  }
  if (existing.status !== 'PENDING') {
    res.status(400).json({ message: 'Chỉ có thể hủy phiếu đang ở trạng thái Chờ duyệt.' });
    return;
  }

  db.prepare(`UPDATE borrow_requests SET status = 'CANCELLED' WHERE id = ?`).run(id);
  res.json({ message: 'Đã hủy phiếu mượn thành công.' });
});

router.patch('/:id/extend', authenticate, (req, res) => {
  syncOverdueRequests();
  const id = Number(req.params.id);
  const newDateRaw = String(req.body?.expected_return_date ?? '').trim();

  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }

  const existing = db
    .prepare(
      `SELECT id, user_id, borrow_date, expected_return_date, status
       FROM borrow_requests
       WHERE id = ?`
    )
    .get(id) as
    | {
        id: number;
        user_id: number;
        borrow_date: string;
        expected_return_date: string;
        status: string;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ message: 'Không tìm thấy phiếu mượn.' });
    return;
  }
  if (existing.user_id !== req.user!.id) {
    res.status(403).json({ message: 'Bạn chỉ có thể gia hạn phiếu mượn của chính mình.' });
    return;
  }
  if (!['BORROWED', 'OVERDUE'].includes(existing.status)) {
    res.status(400).json({ message: 'Chỉ có thể gia hạn phiếu đang mượn hoặc quá hạn.' });
    return;
  }

  const newDate = new Date(newDateRaw);
  const currentExpected = new Date(existing.expected_return_date);
  if (Number.isNaN(newDate.getTime())) {
    res.status(400).json({ message: 'Thời gian gia hạn không hợp lệ.' });
    return;
  }
  if (newDate.getTime() <= currentExpected.getTime()) {
    res.status(400).json({ message: 'Ngày trả mới phải lớn hơn ngày dự kiến trả hiện tại.' });
    return;
  }

  const detailIds = (
    db.prepare(`SELECT equipment_id FROM borrow_details WHERE request_id = ?`).all(id) as Array<{
      equipment_id: number;
    }>
  ).map((d) => d.equipment_id);

  const newIso = newDate.toISOString();
  if (detailIds.length > 0) {
    const check = checkEquipmentConflicts(detailIds, existing.borrow_date, newIso, id);
    if (!check.ok) {
      res.status(409).json({
        message: 'Không thể gia hạn vì thiết bị đã có lịch đặt mượn khác.',
        conflicts: check.conflicts,
      });
      return;
    }
  }

  const nextStatus = newDate.getTime() > Date.now() ? 'BORROWED' : existing.status;
  db.prepare(
    `UPDATE borrow_requests
     SET expected_return_date = ?, status = ?
     WHERE id = ?`
  ).run(newIso, nextStatus, id);

  res.json({
    message: 'Gia hạn thời gian trả thiết bị thành công.',
    expected_return_date: newIso,
    status: nextStatus,
  });
});

export default router;
