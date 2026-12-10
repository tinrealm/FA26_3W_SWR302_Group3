import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { PackagePlus, Pencil, Search, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Layout } from '../components/Layout';
import { AvailabilityBadge, ConditionBadge } from '../components/StatusBadge';
import { AvailabilityStatus, Category, ConditionStatus, Equipment } from '../types';

type EquipmentForm = {
  category_id: string;
  asset_code: string;
  name: string;
  condition_status: ConditionStatus;
  availability_status: AvailabilityStatus;
  image_url: string;
};

const EMPTY_FORM: EquipmentForm = {
  category_id: '',
  asset_code: '',
  name: '',
  condition_status: 'GOOD',
  availability_status: 'AVAILABLE',
  image_url: '',
};

export function InventoryPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [form, setForm] = useState<EquipmentForm>(EMPTY_FORM);
  const [modalOpen, setModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [equipmentData, categoryData] = await Promise.all([
        apiFetch<{ equipments: Equipment[] }>('/api/equipments'),
        apiFetch<{ categories: Category[] }>('/api/categories'),
      ]);
      setEquipment(equipmentData.equipments);
      setCategories(categoryData.categories);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu kho.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredEquipment = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    return equipment.filter((item) => {
      const matchesSearch =
        !keyword ||
        item.asset_code.toLocaleLowerCase('vi').includes(keyword) ||
        item.name.toLocaleLowerCase('vi').includes(keyword) ||
        item.category_name.toLocaleLowerCase('vi').includes(keyword);
      return (
        matchesSearch &&
        (categoryFilter === 'ALL' || item.category_id === Number(categoryFilter)) &&
        (statusFilter === 'ALL' || item.availability_status === statusFilter)
      );
    });
  }, [equipment, search, categoryFilter, statusFilter]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0] ? String(categories[0].id) : '' });
    setError('');
    setNotice('');
    setModalOpen(true);
  };

  const openEdit = (item: Equipment) => {
    setEditing(item);
    setForm({
      category_id: String(item.category_id),
      asset_code: item.asset_code,
      name: item.name,
      condition_status: item.condition_status,
      availability_status: item.availability_status,
      image_url: item.image_url ?? '',
    });
    setError('');
    setNotice('');
    setModalOpen(true);
  };

  const saveEquipment = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        asset_code: form.asset_code.trim(),
        name: form.name.trim(),
        image_url: form.image_url.trim() || null,
      };
      if (editing) {
        await apiFetch(`/api/equipments/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        setNotice('Đã cập nhật thiết bị.');
      } else {
        await apiFetch('/api/equipments', { method: 'POST', body: JSON.stringify(payload) });
        setNotice('Đã thêm thiết bị vào kho.');
      }
      setEditing(null);
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu thiết bị.');
    } finally {
      setSaving(false);
    }
  };

  const deleteEquipment = async (item: Equipment) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thiết bị ${item.asset_code} — ${item.name}?`)) return;
    setError('');
    setNotice('');
    try {
      const result = await apiFetch<{ message: string }>(`/api/equipments/${item.id}`, { method: 'DELETE' });
      setNotice(result.message || 'Đã xóa thiết bị.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa thiết bị.');
    }
  };

  return (
    <Layout title="Quản lý kho thiết bị">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Thiết bị trong kho</h2>
            <p className="mt-1 text-sm text-slate-500">{equipment.length} thiết bị đang được quản lý.</p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <PackagePlus className="h-4 w-4" /> Thêm thiết bị
          </button>
        </div>

        {error && <Notice message={error} error />}
        {notice && <Notice message={notice} />}

        <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_200px_200px]">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm mã tài sản, tên thiết bị..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </label>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">Tất cả danh mục</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="AVAILABLE">Sẵn sàng</option>
            <option value="BORROWED">Đang mượn</option>
            <option value="MAINTENANCE">Đang bảo trì</option>
          </select>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Đang tải kho thiết bị...</div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Thiết bị</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Tình trạng</th>
                    <th className="px-4 py-3">Trạng thái kho</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEquipment.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{item.asset_code}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{item.category_name}</td>
                      <td className="px-4 py-3"><ConditionBadge status={item.condition_status} /></td>
                      <td className="px-4 py-3"><AvailabilityBadge status={item.availability_status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteEquipment(item)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredEquipment.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-500">Không có thiết bị phù hợp.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div role="dialog" aria-modal="true" aria-label={editing ? 'Sửa thiết bị' : 'Thêm thiết bị'} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">{editing ? 'Cập nhật thiết bị' : 'Thêm thiết bị mới'}</h2>
              <button type="button" onClick={() => { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }} aria-label="Đóng" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            {error && <Notice message={error} error />}
            <form onSubmit={saveEquipment} className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Danh mục">
                <select required value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} className="input">
                  <option value="">Chọn danh mục</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </Field>
              <Field label="Mã tài sản">
                <input required value={form.asset_code} onChange={(event) => setForm({ ...form, asset_code: event.target.value })} className="input" placeholder="Ví dụ: CAM-03" />
              </Field>
              <Field label="Tên thiết bị" wide>
                <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="input" />
              </Field>
              <Field label="Tình trạng">
                <select value={form.condition_status} onChange={(event) => setForm({ ...form, condition_status: event.target.value as ConditionStatus })} className="input">
                  <option value="GOOD">Tốt</option><option value="MINOR_DAMAGE">Hỏng nhẹ</option><option value="BROKEN">Hỏng nặng</option>
                </select>
              </Field>
              <Field label="Trạng thái kho">
                <select value={form.availability_status} onChange={(event) => setForm({ ...form, availability_status: event.target.value as AvailabilityStatus })} className="input">
                  <option value="AVAILABLE">Sẵn sàng</option><option value="BORROWED">Đang mượn</option><option value="MAINTENANCE">Đang bảo trì</option>
                </select>
              </Field>
              <Field label="Đường dẫn hình ảnh" wide>
                <input type="url" value={form.image_url} onChange={(event) => setForm({ ...form, image_url: event.target.value })} className="input" placeholder="https://..." />
              </Field>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
                <button type="button" onClick={() => { setModalOpen(false); setEditing(null); setForm(EMPTY_FORM); }} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">Hủy</button>
                <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Thêm thiết bị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`block text-sm font-medium text-slate-700 ${wide ? 'sm:col-span-2' : ''}`}>{label}{children}</label>;
}

function Notice({ message, error = false }: { message: string; error?: boolean }) {
  return <div role={error ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{message}</div>;
}
