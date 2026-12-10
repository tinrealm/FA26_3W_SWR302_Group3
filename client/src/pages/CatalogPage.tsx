import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { EquipmentVisual } from '../components/EquipmentVisual';
import { AvailabilityBadge, ConditionBadge, RequestStatusBadge } from '../components/StatusBadge';
import { ApiError, apiFetch, formatDateTimeVi, toDatetimeLocalValue } from '../api/client';
import { Category, Equipment, EquipmentBookingSlot, EquipmentConflict } from '../types';

export function CatalogPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<number>(0);
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  // Borrow Cart state
  const [cart, setCart] = useState<Equipment[]>([]);
  const [borrowDate, setBorrowDate] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 2 * 60 * 60 * 1000))
  );
  const [expectedReturnDate, setExpectedReturnDate] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 48 * 60 * 60 * 1000))
  );
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<EquipmentConflict[]>([]);
  const [createdRequestId, setCreatedRequestId] = useState<number | null>(null);

  // Schedule Modal state
  const [scheduleModal, setScheduleModal] = useState<{
    equipment: Equipment;
    bookings: EquipmentBookingSlot[];
  } | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(false);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [catRes, eqRes] = await Promise.all([
        apiFetch<{ categories: Category[] }>('/api/categories'),
        apiFetch<{ equipments: Equipment[] }>('/api/equipments'),
      ]);
      setCategories(catRes.categories);
      setEquipments(eqRes.equipments);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải danh mục thiết bị.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  const filteredEquipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipments.filter((eq) => {
      if (selectedCategory !== 0 && eq.category_id !== selectedCategory) return false;
      if (availabilityFilter && eq.availability_status !== availabilityFilter) return false;
      if (q && !eq.name.toLowerCase().includes(q) && !eq.asset_code.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [equipments, selectedCategory, availabilityFilter, search]);

  const stats = useMemo(() => {
    return {
      total: equipments.length,
      available: equipments.filter((e) => e.availability_status === 'AVAILABLE').length,
      borrowed: equipments.filter((e) => e.availability_status === 'BORROWED').length,
      maintenance: equipments.filter((e) => e.availability_status === 'MAINTENANCE').length,
    };
  }, [equipments]);

  const isInCart = (id: number) => cart.some((c) => c.id === id);

  const toggleCart = (eq: Equipment) => {
    setSubmitError(null);
    setConflicts([]);
    setCreatedRequestId(null);
    setCart((prev) =>
      prev.some((c) => c.id === eq.id) ? prev.filter((c) => c.id !== eq.id) : [...prev, eq]
    );
  };

  const openScheduleModal = async (eq: Equipment) => {
    setLoadingSchedule(true);
    try {
      const data = await apiFetch<{ equipment: Equipment; bookings: EquipmentBookingSlot[] }>(
        `/api/equipments/${eq.id}/schedule`
      );
      setScheduleModal({ equipment: eq, bookings: data.bookings });
    } catch {
      setScheduleModal({ equipment: eq, bookings: [] });
    } finally {
      setLoadingSchedule(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setConflicts([]);
    setCreatedRequestId(null);

    if (cart.length === 0) {
      setSubmitError('Vui lòng chọn ít nhất 1 thiết bị vào giỏ mượn.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string; request: { id: number } }>('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          purpose,
          borrow_date: new Date(borrowDate).toISOString(),
          expected_return_date: new Date(expectedReturnDate).toISOString(),
          equipment_ids: cart.map((c) => c.id),
        }),
      });
      setCreatedRequestId(res.request.id);
      setCart([]);
      setPurpose('');
      void fetchCatalog();
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        setConflicts(err.data.conflicts || []);
      } else {
        setSubmitError('Không thể gửi phiếu mượn.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout title="Danh mục & Đăng ký mượn thiết bị">
      {/* Stats bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Tổng thiết bị</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200 p-4">
          <div className="text-xs text-emerald-600 font-medium">Sẵn sàng cho mượn</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{stats.available}</div>
        </div>
        <div className="bg-white rounded-xl border border-amber-200 p-4">
          <div className="text-xs text-amber-600 font-medium">Đang được mượn</div>
          <div className="text-2xl font-bold text-amber-700 mt-1">{stats.borrowed}</div>
        </div>
        <div className="bg-white rounded-xl border border-rose-200 p-4">
          <div className="text-xs text-rose-600 font-medium">Đang bảo trì</div>
          <div className="text-2xl font-bold text-rose-700 mt-1">{stats.maintenance}</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Filters + Catalog Grid */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo tên thiết bị hoặc mã tài sản (VD: CAM-01, Sony)..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <select
                value={availabilityFilter}
                onChange={(e) => setAvailabilityFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="AVAILABLE">Sẵn sàng</option>
                <option value="BORROWED">Đang mượn</option>
                <option value="MAINTENANCE">Đang bảo trì</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory(0)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  selectedCategory === 0
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Tất cả ({equipments.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat.name} ({cat.equipment_count ?? 0})
                </button>
              ))}
            </div>
          </div>

          {loadError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {loadError}
            </div>
          )}

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
              ))}
            </div>
          ) : filteredEquipments.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              Không tìm thấy thiết bị nào phù hợp với bộ lọc.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredEquipments.map((eq) => {
                const selected = isInCart(eq.id);
                const isMaintenance =
                  eq.availability_status === 'MAINTENANCE' || eq.condition_status === 'BROKEN';
                return (
                  <div
                    key={eq.id}
                    className={`bg-white rounded-xl border transition-shadow flex flex-col ${
                      selected
                        ? 'border-blue-500 ring-2 ring-blue-100 shadow-md'
                        : 'border-slate-200 hover:shadow-sm'
                    }`}
                  >
                    <EquipmentVisual assetCode={eq.asset_code} categoryName={eq.category_name} />

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium text-slate-500">{eq.category_name}</div>
                        <h3 className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-2">
                          {eq.name}
                        </h3>

                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                          <AvailabilityBadge status={eq.availability_status} />
                          <ConditionBadge status={eq.condition_status} />
                        </div>

                        {eq.availability_status === 'BORROWED' && (
                          <p className="text-[11px] text-amber-700 mt-2">
                            Đang có người giữ — bấm &ldquo;Xem lịch&rdquo; để chọn ngày sau khi trả hoặc kiểm tra trùng lịch.
                          </p>
                        )}
                        {isMaintenance && (
                          <p className="text-[11px] text-rose-700 mt-2">
                            Thiết bị đang bảo trì / hỏng — không thể đặt mượn.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => void openScheduleModal(eq)}
                          disabled={loadingSchedule}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          Xem lịch ({eq.active_bookings_count ?? 0})
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleCart(eq)}
                          className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                            selected
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : isMaintenance
                              ? 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {selected ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Đã chọn
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              {isMaintenance ? 'Thử chọn (bảo trì)' : 'Thêm vào giỏ'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Borrow Cart */}
        <div className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
                <h2 className="font-bold text-slate-900">Giỏ đăng ký mượn</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                {cart.length} món
              </span>
            </div>

            {createdRequestId && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Đã tạo phiếu mượn #{createdRequestId} (Chờ duyệt)
                </div>
                <Link
                  to="/my-requests"
                  className="inline-block text-xs font-semibold text-emerald-700 underline hover:text-emerald-900"
                >
                  Xem trạng thái tại Phiếu mượn của tôi →
                </Link>
              </div>
            )}

            {submitError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
                <div className="font-semibold flex items-start gap-1.5 text-sm">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
                {conflicts.length > 0 && (
                  <ul className="space-y-1 pl-5 list-disc">
                    {conflicts.map((c) => (
                      <li key={c.equipment_id}>
                        <span className="font-semibold">
                          [{c.asset_code}] {c.equipment_name}:
                        </span>{' '}
                        {c.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {cart.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Chưa có thiết bị nào trong giỏ. Nhấn &ldquo;Thêm vào giỏ&rdquo; ở danh sách bên trái.
              </div>
            ) : (
              <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/70"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-blue-700">
                        {item.asset_code}
                      </div>
                      <div className="text-xs font-medium text-slate-800 truncate">{item.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCart(item)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Xóa khỏi giỏ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleCreateRequest} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Thời gian nhận đồ
                </label>
                <input
                  type="datetime-local"
                  required
                  value={borrowDate}
                  onChange={(e) => setBorrowDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Thời gian dự kiến trả
                </label>
                <input
                  type="datetime-local"
                  required
                  value={expectedReturnDate}
                  onChange={(e) => setExpectedReturnDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mục đích sử dụng
                </label>
                <textarea
                  required
                  rows={3}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="VD: Quay recap sự kiện Chào tân sinh viên..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || cart.length === 0}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors shadow-sm"
              >
                {submitting ? 'Đang kiểm tra lịch & gửi...' : 'Gửi phiếu đăng ký mượn'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Equipment Schedule Modal */}
      {scheduleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-semibold text-blue-700">
                  {scheduleModal.equipment.asset_code}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Lịch đặt mượn — {scheduleModal.equipment.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {scheduleModal.bookings.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 bg-slate-50 rounded-xl">
                Hiện chưa có lịch giữ thiết bị nào đang hoạt động.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {scheduleModal.bookings.map((slot) => (
                  <div
                    key={slot.request_id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        Phiếu #{slot.request_id} • {slot.borrower_name}
                      </span>
                      <RequestStatusBadge status={slot.status} />
                    </div>
                    <div className="text-xs text-slate-600">
                      Từ <span className="font-medium">{formatDateTimeVi(slot.borrow_date)}</span> đến{' '}
                      <span className="font-medium">{formatDateTimeVi(slot.expected_return_date)}</span>
                    </div>
                    <div className="text-xs text-slate-500 italic">{slot.purpose}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
