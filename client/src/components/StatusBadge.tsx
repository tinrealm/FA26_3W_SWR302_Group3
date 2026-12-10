import { AvailabilityStatus, ConditionStatus, MaintenanceStatus, RequestStatus, UserRole } from '../types';

const AVAILABILITY_META: Record<AvailabilityStatus, { label: string; className: string }> = {
  AVAILABLE: { label: 'Sẵn sàng', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  BORROWED: { label: 'Đang mượn', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  MAINTENANCE: { label: 'Đang bảo trì', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const CONDITION_META: Record<ConditionStatus, { label: string; className: string }> = {
  GOOD: { label: 'Tốt', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  MINOR_DAMAGE: { label: 'Hỏng nhẹ', className: 'bg-orange-50 text-orange-700 border-orange-200' },
  BROKEN: { label: 'Hỏng nặng', className: 'bg-red-50 text-red-700 border-red-200' },
};

const REQUEST_STATUS_META: Record<RequestStatus, { label: string; className: string }> = {
  PENDING: { label: 'Chờ duyệt', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'Đã duyệt', className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  REJECTED: { label: 'Từ chối', className: 'bg-rose-50 text-rose-700 border-rose-200' },
  BORROWED: { label: 'Đang mượn', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  RETURNED: { label: 'Đã trả', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  OVERDUE: { label: 'Quá hạn', className: 'bg-red-100 text-red-800 border-red-300 font-semibold' },
  CANCELLED: { label: 'Đã hủy', className: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const ROLE_META: Record<UserRole, { label: string; className: string }> = {
  MEMBER: { label: 'Thành viên', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  MANAGER: { label: 'Thủ kho', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  ADMIN: { label: 'Chủ nhiệm CLB', className: 'bg-purple-50 text-purple-700 border-purple-200' },
};

const MAINTENANCE_META: Record<MaintenanceStatus, { label: string; className: string }> = {
  IN_PROGRESS: { label: 'Đang sửa chữa', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  COMPLETED: { label: 'Hoàn tất', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  const meta = AVAILABILITY_META[status] ?? { label: status, className: 'bg-slate-100 text-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function ConditionBadge({ status }: { status: ConditionStatus }) {
  const meta = CONDITION_META[status] ?? { label: status, className: 'bg-slate-100 text-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const meta = REQUEST_STATUS_META[status] ?? { label: status, className: 'bg-slate-100 text-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const meta = ROLE_META[role] ?? { label: role, className: 'bg-slate-100 text-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export function MaintenanceBadge({ status }: { status: MaintenanceStatus }) {
  const meta = MAINTENANCE_META[status] ?? { label: status, className: 'bg-slate-100 text-slate-700' };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
}
