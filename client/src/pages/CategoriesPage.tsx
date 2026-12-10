import { FormEvent, useCallback, useEffect, useState } from 'react';
import { FolderPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiFetch } from '../api/client';
import { Layout } from '../components/Layout';
import { Category } from '../types';

const emptyForm = { name: '', description: '' };
const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch<{ categories: Category[] }>('/api/categories');
      setCategories(data.categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setForm({ name: category.name, description: category.description ?? '' });
    setError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiFetch(editing ? `/api/categories/${editing.id}` : '/api/categories', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      });
      closeModal();
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu danh mục.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: Category) => {
    if (!window.confirm(`Xóa danh mục "${category.name}"?`)) return;
    setError('');
    try {
      await apiFetch(`/api/categories/${category.id}`, { method: 'DELETE' });
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa danh mục.');
    }
  };

  return (
    <Layout title="Quản lý danh mục loại thiết bị">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Danh mục thiết bị</h2>
            <p className="mt-1 text-sm text-slate-500">Quản lý phân loại và số lượng thiết bị thuộc từng danh mục.</p>
          </div>
          <button type="button" onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Thêm danh mục
          </button>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-5 py-3 font-semibold">Tên danh mục</th><th className="px-5 py-3 font-semibold">Mô tả</th><th className="px-5 py-3 text-center font-semibold">Thiết bị</th><th className="px-5 py-3 text-right font-semibold">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">Đang tải danh mục...</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan={4} className="px-5 py-10 text-center text-slate-500">Chưa có danh mục nào.</td></tr>
                ) : categories.map((category) => (
                  <tr key={category.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-semibold text-slate-900">{category.name}</td>
                    <td className="max-w-md px-5 py-4 text-slate-600">{category.description || '—'}</td>
                    <td className="px-5 py-4 text-center">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{category.equipment_count ?? 0}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => openEdit(category)} aria-label={`Sửa ${category.name}`} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => void deleteCategory(category)} aria-label={`Xóa ${category.name}`} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}>
          <form onSubmit={(event) => void saveCategory(event)} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-blue-50 p-2 text-blue-700"><FolderPlus className="h-5 w-5" /></span>
                <h3 className="text-lg font-bold text-slate-900">{editing ? 'Sửa danh mục' : 'Thêm danh mục'}</h3>
              </div>
              <button type="button" onClick={closeModal} aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <label className="block text-sm font-medium text-slate-700">Tên danh mục
              <input required autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputClass} />
            </label>
            <label className="mt-4 block text-sm font-medium text-slate-700">Mô tả
              <textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={inputClass} />
            </label>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={closeModal} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Hủy</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? 'Đang lưu...' : 'Lưu danh mục'}</button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
