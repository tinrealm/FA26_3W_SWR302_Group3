import { Router } from 'express';
import { db } from '../db/database';
import { authenticate, authorizeRoles } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.post('/', (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  const description = String(req.body?.description ?? '').trim() || null;

  if (!name) {
    res.status(400).json({ message: 'Tên danh mục không được để trống.' });
    return;
  }

  const duplicate = db
    .prepare('SELECT id FROM categories WHERE lower(name) = lower(?)')
    .get(name);
  if (duplicate) {
    res.status(409).json({ message: 'Tên danh mục đã tồn tại.' });
    return;
  }

  const result = db
    .prepare('INSERT INTO categories (name, description) VALUES (?, ?)')
    .run(name, description);
  const category = db
    .prepare('SELECT id, name, description FROM categories WHERE id = ?')
    .get(Number(result.lastInsertRowid));

  res.status(201).json({ category });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const name = String(req.body?.name ?? '').trim();
  const description = String(req.body?.description ?? '').trim() || null;

  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: 'Mã danh mục không hợp lệ.' });
    return;
  }
  if (!name) {
    res.status(400).json({ message: 'Tên danh mục không được để trống.' });
    return;
  }
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) {
    res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    return;
  }
  if (db.prepare('SELECT id FROM categories WHERE lower(name) = lower(?) AND id != ?').get(name, id)) {
    res.status(409).json({ message: 'Tên danh mục đã tồn tại.' });
    return;
  }

  db.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?').run(name, description, id);
  const category = db
    .prepare('SELECT id, name, description FROM categories WHERE id = ?')
    .get(id);
  res.json({ category });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: 'Mã danh mục không hợp lệ.' });
    return;
  }
  if (!db.prepare('SELECT id FROM categories WHERE id = ?').get(id)) {
    res.status(404).json({ message: 'Không tìm thấy danh mục.' });
    return;
  }
  const equipment = db.prepare('SELECT id FROM equipments WHERE category_id = ? LIMIT 1').get(id);
  if (equipment) {
    res.status(400).json({ message: 'Không thể xóa danh mục đang có thiết bị.' });
    return;
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ message: 'Đã xóa danh mục.' });
});

export default router;
