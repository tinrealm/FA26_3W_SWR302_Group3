import { Router } from 'express';
import { db, runInTransaction } from '../db/database';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

function parseId(value: string): number | undefined {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function parseCost(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  const cost = Number(value);
  return Number.isFinite(cost) && cost >= 0 ? cost : undefined;
}

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.get('/', (req, res) => {
  const conditions: string[] = [];
  const params: string[] = [];
  const status = String(req.query.status ?? '').trim().toUpperCase();
  if (status && status !== 'ALL') {
    if (!['IN_PROGRESS', 'COMPLETED'].includes(status)) {
      res.status(400).json({ message: 'Trạng thái bảo trì không hợp lệ.' });
      return;
    }
    conditions.push('ml.status = ?');
    params.push(status);
  }
  const search = String(req.query.search ?? '').trim().toLocaleLowerCase('vi');
  if (search) {
    conditions.push('(lower(e.asset_code) LIKE ? OR lower(e.name) LIKE ? OR lower(ml.issue_description) LIKE ?)');
    const keyword = `%${search}%`;
    params.push(keyword, keyword, keyword);
  }

  const logs = db
    .prepare(
      `SELECT ml.id, ml.equipment_id, e.asset_code, e.name AS equipment_name,
              ml.reported_by, u.full_name AS reporter_name, ml.issue_description,
              ml.cost, ml.status, ml.created_at
       FROM maintenance_logs ml
       JOIN equipments e ON e.id = ml.equipment_id
       JOIN users u ON u.id = ml.reported_by
       ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
       ORDER BY CASE ml.status WHEN 'IN_PROGRESS' THEN 0 ELSE 1 END,
                datetime(ml.created_at) DESC, ml.id DESC`
    )
    .all(...params);
  res.json({ logs });
});

router.post('/', (req, res) => {
  const equipmentId = Number(req.body?.equipment_id);
  const issueDescription = String(req.body?.issue_description ?? '').trim();
  const cost = req.body?.cost === undefined ? 0 : parseCost(req.body.cost);
  if (!Number.isInteger(equipmentId) || equipmentId <= 0) {
    res.status(400).json({ message: 'ID thiết bị không hợp lệ.' });
    return;
  }
  if (!issueDescription) {
    res.status(400).json({ message: 'Vui lòng nhập mô tả sự cố cần bảo trì.' });
    return;
  }
  if (cost === undefined) {
    res.status(400).json({ message: 'Chi phí bảo trì phải là số không âm.' });
    return;
  }

  const result = runInTransaction(() => {
    const equipment = db.prepare('SELECT id FROM equipments WHERE id = ?').get(equipmentId);
    if (!equipment) return { kind: 'missing' as const };
    const inserted = db
      .prepare(
        `INSERT INTO maintenance_logs (equipment_id, reported_by, issue_description, cost, status)
         VALUES (?, ?, ?, ?, 'IN_PROGRESS')`
      )
      .run(equipmentId, req.user!.id, issueDescription, cost);
    db.prepare(`UPDATE equipments SET availability_status = 'MAINTENANCE' WHERE id = ?`).run(equipmentId);
    return { kind: 'created' as const, id: Number(inserted.lastInsertRowid) };
  });

  if (result.kind === 'missing') {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
    return;
  }
  res.status(201).json({ message: 'Đã tạo phiếu bảo trì.', id: result.id });
});

router.patch('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID phiếu bảo trì không hợp lệ.' });
    return;
  }

  const issueDescription =
    req.body?.issue_description === undefined ? undefined : String(req.body.issue_description).trim();
  const cost = req.body?.cost === undefined ? undefined : parseCost(req.body.cost);
  const status = req.body?.status === undefined ? undefined : String(req.body.status).trim().toUpperCase();
  if (issueDescription !== undefined && !issueDescription) {
    res.status(400).json({ message: 'Mô tả sự cố không được để trống.' });
    return;
  }
  if (req.body?.cost !== undefined && cost === undefined) {
    res.status(400).json({ message: 'Chi phí bảo trì phải là số không âm.' });
    return;
  }
  if (status !== undefined && !['IN_PROGRESS', 'COMPLETED'].includes(status)) {
    res.status(400).json({ message: 'Trạng thái bảo trì không hợp lệ.' });
    return;
  }
  if (issueDescription === undefined && cost === undefined && status === undefined) {
    res.status(400).json({ message: 'Vui lòng cung cấp thông tin cần cập nhật.' });
    return;
  }

  const result = runInTransaction(() => {
    const log = db
      .prepare('SELECT id, equipment_id, issue_description, cost, status FROM maintenance_logs WHERE id = ?')
      .get(id) as
      | {
          id: number;
          equipment_id: number;
          issue_description: string;
          cost: number;
          status: string;
        }
      | undefined;
    if (!log) return 'missing';

    db.prepare(
      `UPDATE maintenance_logs
       SET issue_description = ?, cost = ?, status = ?
       WHERE id = ?`
    ).run(
      issueDescription ?? log.issue_description,
      cost ?? log.cost,
      status ?? log.status,
      id
    );

    if (status === 'COMPLETED' && log.status !== 'COMPLETED') {
      const activeLogs = db
        .prepare(
          `SELECT COUNT(*) AS count FROM maintenance_logs
           WHERE equipment_id = ? AND status = 'IN_PROGRESS' AND id != ?`
        )
        .get(log.equipment_id, id) as { count: number };
      if (activeLogs.count === 0) {
        db.prepare(
          `UPDATE equipments SET availability_status = 'AVAILABLE', condition_status = 'GOOD'
           WHERE id = ?`
        ).run(log.equipment_id);
      }
    }
    return 'updated';
  });

  if (result === 'missing') {
    res.status(404).json({ message: 'Không tìm thấy phiếu bảo trì.' });
    return;
  }
  res.json({ message: 'Đã cập nhật phiếu bảo trì.' });
});

export default router;
