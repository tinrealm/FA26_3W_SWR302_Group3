import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Plus, Search, UserRoundPlus, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Layout } from '../components/Layout';
import { RoleBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { User, UserRole } from '../types';

const roleOptions: UserRole[] = ['MEMBER', 'MANAGER', 'ADMIN'];
const roleLabels: Record<UserRole, string> = { MEMBER: 'Thành viên', MANAGER: 'Thủ kho', ADMIN: 'Chủ nhiệm CLB' };
const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const initialForm = { student_code: '', full_name: '', email: '', phone: '', role: 'MEMBER' as UserRole, password: '' };

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setError('');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (roleFilter) params.set('role', roleFilter);
    try {
      const data = await apiFetch<{ users: User[] }>(`/api/users?${params.toString()}`);
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thành viên.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch('/api/users', { method: 'POST', body: JSON.stringify(form) });
      setModalOpen(false);
      setForm(initialForm);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo tài khoản.');
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (target: User, role: UserRole) => {
    if (target.role === role) return;
    setUpdatingId(target.id);
    setError('');
    try {
      await apiFetch(`/api/users/${target.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setUsers((current) => current.map((item) => item.id === target.id ? { ...item, role } : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật vai trò.');
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleStatus = async (target: User) => {
    setUpdatingId(target.id);
    setError('');
    try {
      const is_active = target.is_active ? 0 : 1;
      await apiFetch(`/api/users/${target.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active }),
      });
      setUsers((current) => current.map((item) => item.id === target.id ? { ...item, is_active } : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái tài khoản.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <Layout title="Quản lý thành viên & phân quyền">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Tài khoản thành viên</h2>
            <p className="mt-1 text-sm text-slate-500">Tìm kiếm, phân quyền và quản lý trạng thái tài khoản.</p>
          </div>
          <button type="button" onClick={() => { setError(''); setForm(initialForm); setModalOpen(true); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Thêm thành viên
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên, email hoặc mã sinh viên..." className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} aria-label="Lọc theo vai trò" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
            <option value="">Tất cả vai trò</option>
            {roleOptions.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
          </select>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-5 py-3 font-semibold">Thành viên</th><th className="px-5 py-3 font-semibold">Mã SV</th><th className="px-5 py-3 font-semibold">Vai trò</th><th className="px-5 py-3 font-semibold">Trạng thái</th><th className="px-5 py-3 text-right font-semibold">Tài khoản</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Đang tải danh sách...</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-500">Không tìm thấy thành viên phù hợp.</td></tr>
                ) : users.map((member) => {
                  const isSelf = member.id === currentUser?.id;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{member.full_name}{isSelf && <span className="ml-2 text-xs font-medium text-blue-600">(Bạn)</span>}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{member.email}{member.phone ? ` · ${member.phone}` : ''}</div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{member.student_code}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <RoleBadge role={member.role} />
                          <select
                            value={member.role}
                            aria-label={`Vai trò của ${member.full_name}`}
                            disabled={isSelf || updatingId === member.id}
                            onChange={(event) => void changeRole(member, event.target.value as UserRole)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-60"
                          >
                            {roleOptions.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                          </select>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${member.is_active ? 'text-emerald-700' : 'text-red-700'}`}>
                          <span className={`h-2 w-2 rounded-full ${member.is_active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {member.is_active ? 'Đang hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={isSelf || updatingId === member.id}
                          onClick={() => void toggleStatus(member)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${member.is_active ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}
                        >
                          {updatingId === member.id ? 'Đang cập nhật...' : member.is_active ? 'Khóa' : 'Mở khóa'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <form onSubmit={(event) => void createUser(event)} className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-blue-50 p-2 text-blue-700"><UserRoundPlus className="h-5 w-5" /></span>
                <h3 className="text-lg font-bold text-slate-900">Thêm thành viên mới</h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">Mã sinh viên
                <input required value={form.student_code} onChange={(event) => setForm({ ...form, student_code: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-sm font-medium text-slate-700">Họ tên
                <input required value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-sm font-medium text-slate-700">Email
                <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-sm font-medium text-slate-700">Số điện thoại
                <input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputClass} />
              </label>
              <label className="block text-sm font-medium text-slate-700">Vai trò
                <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })} className={inputClass}>
                  {roleOptions.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">Mật khẩu
                <input required type="password" minLength={6} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className={inputClass} />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? 'Đang tạo...' : 'Tạo tài khoản'}</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
