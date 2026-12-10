import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/database';
import { authenticate, signToken } from '../middleware/auth';
import { AuthUser } from '../types';

const router = Router();

interface UserWithPassword extends AuthUser {
  password_hash: string;
}

router.post('/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    res.status(400).json({ message: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT id, student_code, full_name, email, password_hash, phone, role, is_active
       FROM users
       WHERE lower(email) = ?`
    )
    .get(email) as UserWithPassword | undefined;

  if (!row) {
    res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    return;
  }

  const isHashed = row.password_hash.startsWith('$2a$') || row.password_hash.startsWith('$2b$');
  const valid = isHashed
    ? bcrypt.compareSync(password, row.password_hash)
    : password === row.password_hash;

  if (!valid) {
    res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác.' });
    return;
  }

  if (!row.is_active) {
    res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Chủ nhiệm CLB.' });
    return;
  }

  const user: AuthUser = {
    id: row.id,
    student_code: row.student_code,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    is_active: row.is_active,
  };

  const token = signToken(user);
  res.json({ token, user });
});

router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

export default router;
