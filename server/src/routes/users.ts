import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { UserRole } from '../types';

const router = Router();
const validRoles: UserRole[] = ['MEMBER', 'MANAGER', 'ADMIN'];

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', (req, res) => {
  const role = String(req.query.role ?? '').trim().toUpperCase();
  const search = String(req.query.search ?? '').trim();
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (role && role !== 'ALL') {
    if (!validRoles.includes(role as UserRole)) {
      res.status(400).json({ message: 'Vai trò lọc không hợp lệ.' });
      return;
    }
    clauses.push('role = ?');
    params.push(role);
  }
  if (search) {
    clauses.push('(full_name LIKE ? OR email LIKE ? OR student_code LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const users = db
    .prepare(
      `SELECT id, student_code, full_name, email, phone, role, is_active, created_at
       FROM users ${where}
       ORDER BY created_at DESC, id DESC`
    )
    .all(...params);
  res.json({ users });
});

router.post('/', (req, res) => {
  const studentCode = String(req.body?.student_code ?? '').trim();
  const fullName = String(req.body?.full_name ?? '').trim();
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const phone = String(req.body?.phone ?? '').trim() || null;
  const role = String(req.body?.role ?? 'MEMBER').trim().toUpperCase();

  if (!studentCode || !fullName || !email || !password) {
    res.status(400).json({ message: 'Vui lòng nhập mã sinh viên, họ tên, email và mật khẩu.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ message: 'Email không hợp lệ.' });
    return;
  }
  if (!validRoles.includes(role as UserRole)) {
    res.status(400).json({ message: 'Vai trò không hợp lệ.' });
    return;
  }
  if (db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email)) {
    res.status(409).json({ message: 'Email đã được sử dụng.' });
    return;
  }
  if (db.prepare('SELECT id FROM users WHERE student_code = ?').get(studentCode)) {
    res.status(409).json({ message: 'Mã sinh viên đã được sử dụng.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      `INSERT INTO users (student_code, full_name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(studentCode, fullName, email, passwordHash, phone, role);
  const user = db
    .prepare(
      `SELECT id, student_code, full_name, email, phone, role, is_active, created_at
       FROM users WHERE id = ?`
    )
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ user });
});

router.patch('/:id/role', (req, res) => {
  const id = Number(req.params.id);
  const role = String(req.body?.role ?? '').trim().toUpperCase();
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: 'Mã tài khoản không hợp lệ.' });
    return;
  }
  if (!validRoles.includes(role as UserRole)) {
    res.status(400).json({ message: 'Vai trò phải là MEMBER, MANAGER hoặc ADMIN.' });
    return;
  }
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id)) {
    res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    return;
  }
  if (id === req.user?.id && role !== 'ADMIN') {
    res.status(400).json({ message: 'Bạn không thể tự hạ quyền tài khoản của mình.' });
    return;
  }

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  res.json({ message: 'Đã cập nhật vai trò.' });
});

router.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const isActive = req.body?.is_active;
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ message: 'Mã tài khoản không hợp lệ.' });
    return;
  }
  if (isActive !== 0 && isActive !== 1) {
    res.status(400).json({ message: 'Trạng thái tài khoản phải là 1 (mở) hoặc 0 (khóa).' });
    return;
  }
  if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id)) {
    res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    return;
  }
  if (id === req.user?.id && isActive === 0) {
    res.status(400).json({ message: 'Bạn không thể tự khóa tài khoản của mình.' });
    return;
  }

  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive, id);
  res.json({ message: isActive ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.' });
});

export default router;
