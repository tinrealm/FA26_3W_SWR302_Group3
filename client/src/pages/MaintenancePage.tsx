import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, Wrench, X } from 'lucide-react';
import { apiFetch, formatDateTimeVi } from '../api/client';
import { Layout } from '../components/Layout';
import { MaintenanceBadge } from '../components/StatusBadge';
import { Equipment, MaintenanceLog, MaintenanceStatus } from '../types';

type MaintenanceForm = {
  equipment_id: string;
  issue_description: string;
  cost: string;
  status: MaintenanceStatus;
};

const EMPTY_FORM: MaintenanceForm = {
  equipment_id: '',
  issue_description: '',
  cost: '0',
  status: 'IN_PROGRESS',
};

export function MaintenancePage() {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'ALL' | MaintenanceStatus>('ALL');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceLog | null>(null);
  const [form, setForm] = useState<MaintenanceForm>(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [maintenanceData, equipmentData] = await Promise.all([
        apiFetch<{ logs: MaintenanceLog[] }>('/api/maintenance'),
        apiFetch<{ equipments: Equipment[] }>('/api/equipments'),
      ]);
      setLogs(maintenanceData.logs);
      setEquipment(equipmentData.equipments);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải nhật ký bảo trì.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    return logs.filter((log) => {
      const matchesFilter = filter === 'ALL' || log.status === filter;
      const matchesSearch =
        !keyword ||
        [log.asset_code ?? '', log.equipment_name ?? '', log.issue_description, log.reporter_name ?? '']
          .some((value) => value.toLocaleLowerCase('vi').includes(keyword));
      return matchesFilter && matchesSearch;
    });
  }, [logs, filter, search]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, equipment_id: equipment[0] ? String(equipment[0].id) : '' });
    setError('');
    setNotice('');
    setModalOpen(true);
  };

  const openEdit = (log: MaintenanceLog) => {
    setEditing(log);
    setForm({
      equipment_id: String(log.equipment_id),
      issue_description: log.issue_description,
      cost: String(log.cost),
      status: log.status,
    });
    setError('');
    setNotice('');
    setModalOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await save();
  };

  const save = async (statusOverride?: MaintenanceStatus) => {
    const cost = Number(form.cost);
    if (!Number.isFinite(cost) || cost < 0) {
      setError('Chi phí phải là số không âm.');
      return;
    }
    if (!form.issue_description.trim()) {
      setError('Vui lòng nhập mô tả sự cố.');
      return;
    }
    if (!editing && !form.equipment_id) {
      setError('Vui lòng chọn thiết bị cần bảo trì.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (editing) {
        await apiFetch(`/api/maintenance/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            issue_description: form.issue_description.trim(),
            cost,
            status: statusOverride ?? form.status,
          }),
        });
        setNotice(statusOverride === 'COMPLETED' ? 'Đã hoàn tất sửa chữa.' : 'Đã cập nhật phiếu bảo trì.');
      } else {
        await apiFetch('/api/maintenance', {
          method: 'POST',
          body: JSON.stringify({
            equipment_id: Number(form.equipment_id),
            issue_description: form.issue_description.trim(),
            cost,
          }),
        });
        setNotice('Đã tạo phiếu bảo trì.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu phiếu bảo trì.');
    } finally {
      setSaving(false);
    }
  };

  const countInProgress = logs.filter((log) => log.status === 'IN_PROGRESS').length;
  const countCompleted = logs.filter((log) => log.status === 'COMPLETED').length;

  return (
    <Layout title="Quản lý bảo trì & hư hỏng">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Nhật ký bảo trì</h2>
            <p className="mt-1 text-sm text-slate-500">Theo dõi sự cố, chi phí và tình trạng sửa chữa.</p>
          </div>
          <button type="button" onClick={openNew} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Tạo phiếu bảo trì mới
          </button>
        </div>

        {error && <Notice message={error} error />}
        {notice && <Notice message={notice} />}

        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryCard label="Tổng nhật ký" value={logs.length} />
          <SummaryCard label="Đang xử lý" value={countInProgress} warning />
          <SummaryCard label="Đã hoàn tất" value={countCompleted} />
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm mã, tên thiết bị hoặc mô tả..." className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500" />
          </label>
          <select value={filter} onChange={(event) => setFilter(event.target.value as 'ALL' | MaintenanceStatus)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-56">
            <option value="ALL">Tất cả trạng thái</option>
            <option value="IN_PROGRESS">Đang sửa chữa</option>
            <option value="COMPLETED">Đã hoàn tất</option>
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Đang tải nhật ký bảo trì...</div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Thiết bị</th>
                    <th className="px-4 py-3">Sự cố</th>
                    <th className="px-4 py-3">Người ghi nhận</th>
                    <th className="px-4 py-3">Chi phí</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Ngày tạo</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{log.asset_code} · {log.equipment_name}</div>
                      </td>
                      <td className="max-w-sm px-4 py-3 text-slate-600">{log.issue_description}</td>
                      <td className="px-4 py-3 text-slate-600">{log.reporter_name ?? '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{Number(log.cost).toLocaleString('vi-VN')} ₫</td>
                      <td className="px-4 py-3"><MaintenanceBadge status={log.status} /></td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDateTimeVi(log.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => openEdit(log)} className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                            Cập nhật
                          </button>
                          {log.status === 'IN_PROGRESS' && (
                            <button type="button" onClick={() => openEdit(log)} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn tất sửa chữa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500">Không có nhật ký bảo trì phù hợp.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" aria-label={editing ? 'Cập nhật bảo trì' : 'Tạo phiếu bảo trì'} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">{editing ? 'Cập nhật phiếu bảo trì' : 'Tạo phiếu bảo trì mới'}</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Đóng" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            {error && <Notice message={error} error />}
            <form onSubmit={submit} className="mt-4 space-y-4">
              {!editing && (
                <Field label="Thiết bị">
                  <select required value={form.equipment_id} onChange={(event) => setForm({ ...form, equipment_id: event.target.value })} className="input">
                    <option value="">Chọn thiết bị</option>
                    {equipment.map((item) => <option key={item.id} value={item.id}>{item.asset_code} · {item.name}</option>)}
                  </select>
                </Field>
              )}
              {editing && (
                <div className="rounded-lg bg-slate-50 p-3 text-sm font-medium text-slate-700">
                  {editing.asset_code} · {editing.equipment_name}
                </div>
              )}
              <Field label="Mô tả sự cố">
                <textarea required rows={4} value={form.issue_description} onChange={(event) => setForm({ ...form, issue_description: event.target.value })} className="input" placeholder="Mô tả chi tiết vấn đề và hạng mục cần sửa..." />
              </Field>
              <Field label="Chi phí sửa chữa (VNĐ)">
                <input required type="number" min="0" step="1" value={form.cost} onChange={(event) => setForm({ ...form, cost: event.target.value })} className="input" />
              </Field>
              {editing && (
                <Field label="Trạng thái phiếu">
                  <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as MaintenanceStatus })} className="input">
                    <option value="IN_PROGRESS">Đang sửa chữa</option>
                    <option value="COMPLETED">Hoàn tất</option>
                  </select>
                </Field>
              )}
              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Hủy</button>
                {editing && editing.status === 'IN_PROGRESS' && (
                  <button type="button" onClick={() => void save('COMPLETED')} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                    <CheckCircle2 className="h-4 w-4" /> {saving ? 'Đang lưu...' : 'Hoàn tất sửa chữa'}
                  </button>
                )}
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? 'Đang lưu...' : editing ? 'Lưu cập nhật' : 'Tạo phiếu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

function SummaryCard({ label, value, warning = false }: { label: string; value: number; warning?: boolean }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className={`mt-2 text-2xl font-bold ${warning ? 'text-amber-600' : 'text-slate-900'}`}>{value}</p></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-slate-700">{label}{children}</label>;
}

function Notice({ message, error = false }: { message: string; error?: boolean }) {
  return <div role={error ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{message}</div>;
}
