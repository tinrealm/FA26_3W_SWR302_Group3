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

export type MaintenanceStatus = 'IN_PROGRESS' | 'COMPLETED';

export interface User {
  id: number;
  student_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: number;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  equipment_count?: number;
  available_count?: number;
}

export interface Equipment {
  id: number;
  category_id: number;
  category_name: string;
  asset_code: string;
  name: string;
  image_url: string | null;
  condition_status: ConditionStatus;
  availability_status: AvailabilityStatus;
  active_bookings_count?: number;
}

export interface EquipmentBookingSlot {
  request_id: number;
  status: RequestStatus;
  borrow_date: string;
  expected_return_date: string;
  purpose: string;
  borrower_name: string;
}

export interface BorrowDetail {
  id: number;
  request_id: number;
  equipment_id: number;
  asset_code: string;
  equipment_name: string;
  category_name: string;
  condition_status: ConditionStatus;
  availability_status: AvailabilityStatus;
  condition_before: string | null;
  condition_after: string | null;
  note: string | null;
}

export interface BorrowRequest {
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
  status: RequestStatus;
  reject_reason: string | null;
  created_at: string;
  details: BorrowDetail[];
}

export interface MaintenanceLog {
  id: number;
  equipment_id: number;
  asset_code?: string;
  equipment_name?: string;
  reported_by: number;
  reporter_name?: string;
  issue_description: string;
  cost: number;
  status: MaintenanceStatus;
  created_at: string;
}

export interface EquipmentConflict {
  equipment_id: number;
  asset_code: string;
  equipment_name: string;
  reason: string;
}

export interface DashboardSummary {
  equipmentStats: {
    total: number;
    available: number;
    borrowed: number;
    maintenance: number;
  };
  requestStats: {
    pending: number;
    approved: number;
    borrowed: number;
    overdue: number;
  };
  topEquipments: Array<{
    id: number;
    asset_code: string;
    name: string;
    borrow_count: number;
  }>;
  overdueRequests: BorrowRequest[];
  damageHistory: Array<{
    user_id: number;
    student_code: string;
    full_name: string;
    incident_count: number;
  }>;
}
