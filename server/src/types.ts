export type UserRole = 'MEMBER' | 'MANAGER' | 'ADMIN';

export type ConditionStatus = 'GOOD' | 'MINOR_DAMAGE' | 'BROKEN';

export type AvailabilityStatus = 'AVAILABLE' | 'BORROWED' | 'MAINTENANCE';

export type RequestStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'BORROWED'
  | 'RETURNED'
  | 'OVERDUE'
  | 'CANCELLED';

export interface AuthUser {
  id: number;
  student_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
