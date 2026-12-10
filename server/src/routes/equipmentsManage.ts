import { Router } from 'express';
import { db, runInTransaction } from '../db/database';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();
const conditionStatuses = ['GOOD', 'MINOR_DAMAGE', 'BROKEN'];
const availabilityStatuses = ['AVAILABLE', 'BORROWED', 'MAINTENANCE'];

interface EquipmentInput {
  category_id: number;
  asset_code: string;
  name: string;
  condition_status: string;
  availability_status: string;
  image_url: string | null;
}

function parseId(value: string): number | undefined {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

function readInput(body: Record<string, unknown>, partial: boolean): EquipmentInput | string {
  const categoryId = body.category_id === undefined && partial ? undefined : Number(body.category_id);
  const assetCode = body.asset_code === undefined && partial ? undefined : String(body.asset_code ?? '').trim();
  const name = body.name === undefined && partial ? undefined : String(body.name ?? '').trim();
  const conditionStatus =
    body.condition_status === undefined && partial ? undefined : String(body.condition_status ?? '');
  const availabilityStatus =
    body.availability_status === undefined && partial ? undefined : String(body.availability_status ?? '');
  const imageUrl =
    body.image_url === undefined && partial
      ? undefined
      : String(body.image_url ?? '').trim() || null;

  if (
    (categoryId !== undefined && (!Number.isInteger(categoryId) || categoryId <= 0)) ||
    (assetCode !== undefined && !assetCode) ||
    (name !== undefined && !name) ||
    (conditionStatus !== undefined && !conditionStatuses.includes(conditionStatus)) ||
    (availabilityStatus !== undefined && !availabilityStatuses.includes(availabilityStatus))
  ) {
    return 'Thông tin thiết bị không hợp lệ.';
  }
  if (!partial && (categoryId === undefined || assetCode === undefined || name === undefined)) {
    return 'Vui lòng nhập danh mục, mã tài sản và tên thiết bị.';
  }

  return {
    category_id: categoryId as number,
    asset_code: assetCode as string,
    name: name as string,
    condition_status: conditionStatus ?? 'GOOD',
    availability_status: availabilityStatus ?? 'AVAILABLE',
    image_url: imageUrl ?? null,
  };
}

router.use(authenticate, authorizeRoles('MANAGER', 'ADMIN'));

router.post('/', (req, res) => {
  const input = readInput(req.body ?? {}, false);
  if (typeof input === 'string') {
    res.status(400).json({ message: input });
    return;
  }

  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(input.category_id);
  if (!category) {
    res.status(400).json({ message: 'Danh mục thiết bị không tồn tại.' });
    return;
  }
  const duplicate = db.prepare('SELECT id FROM equipments WHERE asset_code = ?').get(input.asset_code);
  if (duplicate) {
    res.status(409).json({ message: 'Mã tài sản đã được sử dụng.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO equipments
       (category_id, asset_code, name, condition_status, availability_status, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.category_id,
      input.asset_code,
      input.name,
      input.condition_status,
      input.availability_status,
      input.image_url
    );
  res.status(201).json({ message: 'Đã thêm thiết bị vào kho.', id: Number(result.lastInsertRowid) });
});

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID thiết bị không hợp lệ.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM equipments WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
    return;
  }

  const input = readInput(req.body ?? {}, true);
  if (typeof input === 'string') {
    res.status(400).json({ message: input });
    return;
  }
  const categoryId = req.body?.category_id === undefined ? undefined : input.category_id;
  const assetCode = req.body?.asset_code === undefined ? undefined : input.asset_code;
  if (categoryId !== undefined && !db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId)) {
    res.status(400).json({ message: 'Danh mục thiết bị không tồn tại.' });
    return;
  }
  if (
    assetCode !== undefined &&
    db.prepare('SELECT id FROM equipments WHERE asset_code = ? AND id != ?').get(assetCode, id)
  ) {
    res.status(409).json({ message: 'Mã tài sản đã được thiết bị khác sử dụng.' });
    return;
  }

  const currentRow = db
    .prepare(
      `SELECT category_id, asset_code, name, condition_status, availability_status, image_url
       FROM equipments WHERE id = ?`
    )
    .get(id);
  if (!currentRow) {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
    return;
  }

  const current: EquipmentInput = {
    category_id: Number(currentRow.category_id),
    asset_code: String(currentRow.asset_code),
    name: String(currentRow.name),
    condition_status: String(currentRow.condition_status),
    availability_status: String(currentRow.availability_status),
    image_url: currentRow.image_url == null ? null : String(currentRow.image_url),
  };
  const next = {
    category_id: categoryId ?? current.category_id,
    asset_code: assetCode ?? current.asset_code,
    name: req.body?.name === undefined ? current.name : input.name,
    condition_status:
      req.body?.condition_status === undefined ? current.condition_status : input.condition_status,
    availability_status:
      req.body?.availability_status === undefined ? current.availability_status : input.availability_status,
    image_url: req.body?.image_url === undefined ? current.image_url : input.image_url,
  };

  db.prepare(
    `UPDATE equipments SET category_id = ?, asset_code = ?, name = ?, condition_status = ?,
     availability_status = ?, image_url = ? WHERE id = ?`
  ).run(
    next.category_id,
    next.asset_code,
    next.name,
    next.condition_status,
    next.availability_status,
    next.image_url,
    id
  );
  res.json({ message: 'Đã cập nhật thông tin thiết bị.' });
});

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ message: 'ID thiết bị không hợp lệ.' });
    return;
  }

  const result = runInTransaction(() => {
    const equipment = db.prepare('SELECT id FROM equipments WHERE id = ?').get(id);
    if (!equipment) return 'missing';
    const borrowed = db.prepare('SELECT id FROM borrow_details WHERE equipment_id = ? LIMIT 1').get(id);
    if (borrowed) return 'borrow-history';
    const maintenance = db.prepare('SELECT id FROM maintenance_logs WHERE equipment_id = ? LIMIT 1').get(id);
    if (maintenance) return 'maintenance-history';
    db.prepare('DELETE FROM equipments WHERE id = ?').run(id);
    return 'deleted';
  });

  if (result === 'missing') {
    res.status(404).json({ message: 'Không tìm thấy thiết bị.' });
  } else if (result === 'borrow-history') {
    res.status(400).json({ message: 'Không thể xóa thiết bị đã có lịch sử mượn.' });
  } else if (result === 'maintenance-history') {
    res.status(400).json({ message: 'Không thể xóa thiết bị đã có nhật ký bảo trì.' });
  } else {
    res.json({ message: 'Đã xóa thiết bị khỏi kho.' });
  }
});

export default router;
