import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { AuthUser, UserRole } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'swr302-club-equipment-secret-2026';

interface TokenPayload {
  userId: number;
  role: UserRole;
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }

  const token = header.slice(7).trim();
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    const user = db
      .prepare(
        `SELECT id, student_code, full_name, email, phone, role, is_active
         FROM users
         WHERE id = ?`
      )
      .get(decoded.userId) as AuthUser | undefined;

    if (!user) {
      res.status(401).json({ message: 'Tài khoản không tồn tại.' });
      return;
    }
    if (!user.is_active) {
      res.status(403).json({ message: 'Tài khoản đã bị vô hiệu hóa.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Vui lòng đăng nhập.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Bạn không có quyền thực hiện thao tác này.' });
      return;
    }
    next();
  };
}
