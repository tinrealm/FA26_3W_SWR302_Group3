import { Router } from 'express';
import { db, runInTransaction, syncOverdueRequests } from '../db/database';
import { authenticate, authorizeRoles } from '../middleware/auth';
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

interface InspectionItem {
  equipment_id: number;
  condition_status: 'GOOD' | 'MINOR_DAMAGE' | 'BROKEN';
  condition_after: string;
  note?: string;
  issue_description?: string;
}

class RequestActionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly conflicts?: unknown[]
  ) {
    super(message);
  }
}

function parseId(value: string): number | undefined {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.get('/', (req, res) => {
  syncOverdueRequests();
  const conditions: string[] = [];
  const params: Array<string | number> = [];
  const status = String(req.query.status ?? '').trim().toUpperCase();
  const allowedStatuses = ['OVERDUE', 'PENDING', 'APPROVED', 'BORROWED', 'RETURNED', 'REJECTED', 'CANCELLED'];

  if (status && status !== 'ALL') {
    if (!allowedStatuses.includes(status)) {
      res.status(400).json({ message: 'Trạng thái phiếu mượn không hợp lệ.' });
      return;
    }
    conditions.push('br.status = ?');
    params.push(status);
  }

  const search = String(req.query.search ?? '').trim().toLocaleLowerCase('vi');
  if (search) {
    const keyword = `%${search}%`;
    conditions.push(
      '(lower(u.full_name) LIKE ? OR lower(u.student_code) LIKE ? OR lower(br.purpose) LIKE ?)'
    );
    params.push(keyword, keyword, keyword);
  }

  const rows = db
    .prepare(
      `SELECT br.*, u.full_name AS borrower_name, u.student_code,
              ap.full_name AS approver_name
       FROM borrow_requests br
       JOIN users u ON u.id = br.user_id
       LEFT JOIN users ap ON ap.id = br.approved_by
       ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
       ORDER BY CASE br.status
         WHEN 'OVERDUE' THEN 0 WHEN 'PENDING' THEN 1 WHEN 'APPROVED' THEN 2
         WHEN 'BORROWED' THEN 3 ELSE 4 END,
         datetime(br.created_at) DESC, br.id DESC`
    )
    .all(...params) as unknown as RequestRow[];

  res.json({ requests: attachDetailsToRequests(rows) });
});

router.patch('/:id/approve', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }

  const result = runInTransaction(() => {
    const request = db
      .prepare('SELECT id, status, borrow_date, expected_return_date FROM borrow_requests WHERE id = ?')
      .get(id) as { id: number; status: string; borrow_date: string; expected_return_date: string } | undefined;
    if (!request) return { kind: 'missing' as const };
    if (request.status !== 'PENDING') return { kind: 'invalid' as const, status: request.status };

    const equipmentIds = (
      db.prepare('SELECT equipment_id FROM borrow_details WHERE request_id = ?').all(id) as Array<{
        equipment_id: number;
      }>
    ).map((item) => item.equipment_id);
    if (equipmentIds.length === 0) return { kind: 'empty' as const };
    const check = checkEquipmentConflicts(
      equipmentIds,
      request.borrow_date,
      request.expected_return_date,
      id
    );
    if (!check.ok) return { kind: 'conflict' as const, conflicts: check.conflicts };

    db.prepare(
      `UPDATE borrow_requests SET status = 'APPROVED', approved_by = ? WHERE id = ? AND status = 'PENDING'`
    ).run(req.user!.id, id);
    return { kind: 'approved' as const };
  });

  if (result.kind === 'missing') {
    res.status(404).json({ message: 'Không tìm thấy phiếu mượn.' });
  } else if (result.kind === 'invalid') {
    res.status(400).json({ message: `Chỉ có thể duyệt phiếu đang chờ duyệt (trạng thái hiện tại: ${result.status}).` });
  } else if (result.kind === 'conflict') {
    res.status(409).json({
      message: 'Thiết bị bị trùng lịch hoặc đang hỏng / bảo trì, không thể duyệt phiếu.',
      conflicts: result.conflicts,
    });
  } else if (result.kind === 'empty') {
    res.status(400).json({ message: 'Phiếu mượn chưa có thiết bị để duyệt.' });
  } else {
    res.json({ message: 'Đã duyệt phiếu mượn.' });
  }
});

router.patch('/:id/reject', (req, res) => {
  const id = parseId(req.params.id);
  const reason = String(req.body?.reject_reason ?? '').trim();
  if (!id) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }
  if (!reason) {
    res.status(400).json({ message: 'Vui lòng nhập lý do từ chối.' });
    return;
  }

  const result = runInTransaction(() => {
    const request = db.prepare('SELECT status FROM borrow_requests WHERE id = ?').get(id) as
      | { status: string }
      | undefined;
    if (!request) return 'missing';
    if (request.status !== 'PENDING') return 'invalid';
    db.prepare(
      `UPDATE borrow_requests SET status = 'REJECTED', approved_by = ?, reject_reason = ? WHERE id = ?`
    ).run(req.user!.id, reason, id);
    return 'rejected';
  });

  if (result === 'missing') {
    res.status(404).json({ message: 'Không tìm thấy phiếu mượn.' });
  } else if (result === 'invalid') {
    res.status(400).json({ message: 'Chỉ có thể từ chối phiếu đang chờ duyệt.' });
  } else {
    res.json({ message: 'Đã từ chối phiếu mượn.' });
  }
});

router.patch('/:id/checkout', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }

  const rawItems = req.body?.items;
  if (rawItems !== undefined && !Array.isArray(rawItems)) {
    res.status(400).json({ message: 'Danh sách kiểm tra khi bàn giao không hợp lệ.' });
    return;
  }
  const items = (rawItems ?? []) as Array<{ detail_id: number; condition_before: string; note?: string }>;
  const detailIds = new Set<number>();
  for (const item of items) {
    const detailId = Number(item?.detail_id);
    if (
      !Number.isInteger(detailId) ||
      detailId <= 0 ||
      detailIds.has(detailId) ||
      typeof item?.condition_before !== 'string' ||
      !item.condition_before.trim() ||
      (item.note !== undefined && typeof item.note !== 'string')
    ) {
      res.status(400).json({ message: 'Thông tin tình trạng bàn giao không hợp lệ hoặc bị trùng.' });
      return;
    }
    detailIds.add(detailId);
  }

  try {
    runInTransaction(() => {
      const request = db.prepare('SELECT status FROM borrow_requests WHERE id = ?').get(id) as
        | { status: string }
        | undefined;
      if (!request) throw new RequestActionError(404, 'Không tìm thấy phiếu mượn.');
      if (request.status !== 'APPROVED') {
        throw new RequestActionError(400, 'Chỉ có thể bàn giao phiếu đã được duyệt.');
      }

      const details = db
        .prepare(
          `SELECT bd.id AS detail_id, e.id AS equipment_id, e.asset_code, e.name,
                  e.condition_status, e.availability_status
           FROM borrow_details bd JOIN equipments e ON e.id = bd.equipment_id
           WHERE bd.request_id = ?`
        )
        .all(id) as Array<{
        detail_id: number;
        equipment_id: number;
        asset_code: string;
        name: string;
        condition_status: string;
        availability_status: string;
      }>;
      if (details.length === 0) throw new RequestActionError(400, 'Phiếu mượn chưa có thiết bị.');

      const unavailable = details.filter(
        (item) => item.availability_status !== 'AVAILABLE' || item.condition_status === 'BROKEN'
      );
      if (unavailable.length) {
        throw new RequestActionError(
          409,
          'Không thể bàn giao vì có thiết bị không còn sẵn sàng hoặc đã hỏng.',
          unavailable.map((item) => ({
            equipment_id: item.equipment_id,
            asset_code: item.asset_code,
            equipment_name: item.name,
            reason: item.condition_status === 'BROKEN' ? 'Thiết bị đang hỏng.' : 'Thiết bị không ở trạng thái sẵn sàng.',
          }))
        );
      }
      const requestDetailIds = new Set(details.map((item) => item.detail_id));
      if ([...detailIds].some((detailId) => !requestDetailIds.has(detailId))) {
        throw new RequestActionError(400, 'Thiết bị bàn giao không thuộc phiếu mượn này.');
      }

      const updateDetail = db.prepare(
        `UPDATE borrow_details SET condition_before = ?, note = ? WHERE id = ? AND request_id = ?`
      );
      for (const item of items) {
        updateDetail.run(item.condition_before.trim(), item.note?.trim() || null, Number(item.detail_id), id);
      }

      db.prepare(`UPDATE borrow_requests SET status = 'BORROWED' WHERE id = ?`).run(id);
      db.prepare(
        `UPDATE equipments SET availability_status = 'BORROWED'
         WHERE id IN (SELECT equipment_id FROM borrow_details WHERE request_id = ?)`
      ).run(id);
    });
    res.json({ message: 'Đã bàn giao thiết bị và cập nhật trạng thái phiếu.' });
  } catch (error) {
    if (error instanceof RequestActionError) {
      res.status(error.status).json({
        message: error.message,
        ...(error.conflicts ? { conflicts: error.conflicts } : {}),
      });
      return;
    }
    throw error;
  }
});

router.patch('/:id/checkin', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID phiếu mượn không hợp lệ.' });
    return;
  }

  const rawItems = req.body?.items;
  const validConditions = ['GOOD', 'MINOR_DAMAGE', 'BROKEN'];
  if (!Array.isArray(rawItems)) {
    res.status(400).json({ message: 'Vui lòng gửi danh sách kiểm tra thiết bị khi nhận lại.' });
    return;
  }
  const items = rawItems as InspectionItem[];
  const equipmentIds = new Set<number>();
  for (const item of items) {
    const equipmentId = Number(item?.equipment_id);
    if (
      !Number.isInteger(equipmentId) ||
      equipmentId <= 0 ||
      equipmentIds.has(equipmentId) ||
      !validConditions.includes(item?.condition_status) ||
      typeof item?.condition_after !== 'string' ||
      !item.condition_after.trim() ||
      (item.note !== undefined && typeof item.note !== 'string') ||
      (item.issue_description !== undefined && typeof item.issue_description !== 'string') ||
      (item.condition_status === 'BROKEN' &&
        !String(item.issue_description ?? item.condition_after).trim())
    ) {
      res.status(400).json({ message: 'Thông tin nghiệm thu không hợp lệ hoặc bị trùng.' });
      return;
    }
    equipmentIds.add(equipmentId);
  }

  try {
    runInTransaction(() => {
      const request = db.prepare('SELECT status FROM borrow_requests WHERE id = ?').get(id) as
        | { status: string }
        | undefined;
      if (!request) throw new RequestActionError(404, 'Không tìm thấy phiếu mượn.');
      if (!['BORROWED', 'OVERDUE'].includes(request.status)) {
        throw new RequestActionError(400, 'Chỉ có thể nghiệm thu phiếu đang mượn hoặc quá hạn.');
      }

      const details = db
        .prepare('SELECT id, equipment_id FROM borrow_details WHERE request_id = ?')
        .all(id) as Array<{ id: number; equipment_id: number }>;
      const expectedIds = new Set(details.map((detail) => detail.equipment_id));
      if (details.length === 0) {
        if (items.length > 0) {
          throw new RequestActionError(400, 'Phiếu này không có thiết bị đính kèm.');
        }
      } else if (
        expectedIds.size !== details.length ||
        equipmentIds.size !== expectedIds.size ||
        [...equipmentIds].some((equipmentId) => !expectedIds.has(equipmentId))
      ) {
        throw new RequestActionError(400, 'Danh sách nghiệm thu phải khớp chính xác với thiết bị trong phiếu.');
      }

      const updateDetail = db.prepare(
        `UPDATE borrow_details SET condition_after = ?, note = ? WHERE request_id = ? AND equipment_id = ?`
      );
      const updateEquipment = db.prepare(
        `UPDATE equipments SET condition_status = ?, availability_status = ? WHERE id = ?`
      );
      const insertMaintenance = db.prepare(
        `INSERT INTO maintenance_logs (equipment_id, reported_by, issue_description, cost, status)
         VALUES (?, ?, ?, 0, 'IN_PROGRESS')`
      );

      for (const item of items) {
        const note = item.note?.trim() || null;
        updateDetail.run(item.condition_after.trim(), note, id, Number(item.equipment_id));
        if (item.condition_status === 'BROKEN') {
          updateEquipment.run('BROKEN', 'MAINTENANCE', Number(item.equipment_id));
          insertMaintenance.run(
            Number(item.equipment_id),
            req.user!.id,
            String(item.issue_description ?? '').trim() ||
              item.condition_after.trim() ||
              'Phát hiện hư hỏng khi Check-in'
          );
        } else {
          updateEquipment.run(item.condition_status, 'AVAILABLE', Number(item.equipment_id));
        }
      }

      db.prepare(
        `UPDATE borrow_requests SET status = 'RETURNED', actual_return_date = ? WHERE id = ?`
      ).run(new Date().toISOString(), id);
    });
    res.json({ message: 'Đã nghiệm thu và ghi nhận thiết bị trả.' });
  } catch (error) {
    if (error instanceof RequestActionError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    throw error;
  }
});

export default router;
