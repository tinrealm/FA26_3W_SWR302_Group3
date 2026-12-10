import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, ClipboardCheck, LoaderCircle, Search, X } from 'lucide-react';
import { Layout } from '../components/Layout';
import { RequestStatusBadge } from '../components/StatusBadge';
import { ApiError, apiFetch, formatDateTimeVi } from '../api/client';
import { BorrowRequest, ConditionStatus, EquipmentConflict, RequestStatus } from '../types';

type RequestTab = 'ALL' | 'OVERDUE' | 'PENDING' | 'APPROVED' | 'BORROWED' | 'RETURNED' | 'REJECTED';
type CheckoutItem = { detail_id: number; condition_before: string; note: string };
type CheckinItem = {
  equipment_id: number;
  condition_status: ConditionStatus;
  condition_after: string;
  note: string;
  issue_description: string;
};

const TABS: Array<{ value: RequestTab; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'OVERDUE', label: 'Quá hạn' },
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'BORROWED', label: 'Đang mượn' },
  { value: 'RETURNED', label: 'Đã trả' },
  { value: 'REJECTED', label: 'Từ chối' },
];

export function ManagerRequestsPage() {
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<RequestTab>('ALL');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [conflicts, setConflicts] = useState<EquipmentConflict[]>([]);
  const [rejecting, setRejecting] = useState<BorrowRequest | null>(null);
  const [checkout, setCheckout] = useState<BorrowRequest | null>(null);
  const [checkin, setCheckin] = useState<BorrowRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [checkoutItems, setCheckoutItems] = useState<CheckoutItem[]>([]);
  const [checkinItems, setCheckinItems] = useState<CheckinItem[]>([]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ requests: BorrowRequest[] }>('/api/requests');
      setRequests(data.requests);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách phiếu mượn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const visibleRequests = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    return requests.filter((request) => {
      const matchesTab = tab === 'ALL' || request.status === tab;
      const matchesSearch =
        !keyword ||
        [request.borrower_name, request.student_code, request.purpose]
          .some((value) => value.toLocaleLowerCase('vi').includes(keyword));
      return matchesTab && matchesSearch;
    });
  }, [requests, search, tab]);

  const runAction = async (path: string, body?: unknown) => {
    setBusy(true);
    setError('');
    setConflicts([]);
    try {
      await apiFetch(path, {
        method: 'PATCH',
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      setRejecting(null);
      setCheckout(null);
      setCheckin(null);
      await loadRequests();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setConflicts(err.data.conflicts ?? []);
      } else {
        setError(err instanceof Error ? err.message : 'Không thể hoàn tất thao tác.');
      }
    } finally {
      setBusy(false);
    }
  };

  const submitReject = (event: FormEvent) => {
    event.preventDefault();
    if (!rejecting || !rejectReason.trim()) return;
    void runAction(`/api/requests/${rejecting.id}/reject`, { reject_reason: rejectReason.trim() });
    setRejectReason('');
  };

  const submitCheckout = (event: FormEvent) => {
    event.preventDefault();
    if (!checkout) return;
    void runAction(`/api/requests/${checkout.id}/checkout`, { items: checkoutItems });
  };

  const submitCheckin = (event: FormEvent) => {
    event.preventDefault();
    if (!checkin) return;
    if (
      checkinItems.some(
        (item) =>
          !item.condition_after.trim() ||
          (item.condition_status === 'BROKEN' && !item.issue_description.trim())
      )
    ) {
      setError('Vui lòng nhập tình trạng sau khi sử dụng và mô tả bắt buộc cho thiết bị hỏng.');
      return;
    }
    void runAction(`/api/requests/${checkin.id}/checkin`, {
      items: checkinItems.map(({ issue_description, ...item }) => ({
        ...item,
        ...(item.condition_status === 'BROKEN' ? { issue_description } : {}),
      })),
    });
  };

  const beginCheckout = (request: BorrowRequest) => {
    setError('');
    setConflicts([]);
    setCheckout(request);
    setCheckoutItems(
      request.details.map((detail) => ({
        detail_id: detail.id,
        condition_before: detail.condition_before || 'Nguyên vẹn, hoạt động tốt',
        note: detail.note || '',
      }))
    );
  };

  const beginCheckin = (request: BorrowRequest) => {
    setError('');
    setConflicts([]);
    setCheckin(request);
    setCheckinItems(
      request.details.map((detail) => ({
        equipment_id: detail.equipment_id,
        condition_status: detail.condition_status === 'BROKEN' ? 'GOOD' : detail.condition_status,
        condition_after: '',
        note: '',
        issue_description: '',
      }))
    );
  };

  const updateCheckoutItem = (index: number, patch: Partial<CheckoutItem>) =>
    setCheckoutItems((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const updateCheckinItem = (index: number, patch: Partial<CheckinItem>) =>
    setCheckinItems((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  return (
    <Layout title="Duyệt phiếu & Giao nhận">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Quản lý phiếu mượn</h2>
            <p className="mt-1 text-sm text-slate-500">Duyệt, bàn giao và nghiệm thu thiết bị.</p>
          </div>
          <label className="relative block w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm tên, mã SV hoặc mục đích..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </label>
        </div>

        <div className="flex gap-2 overflow-x-auto border-b border-slate-200">
          {TABS.map(({ value, label }) => {
            const count = value === 'ALL' ? requests.length : requests.filter((request) => request.status === value).length;
            return (
              <button
                type="button"
                key={value}
                onClick={() => setTab(value)}
                className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium ${
                  tab === value ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {label} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{count}</span>
              </button>
            );
          })}
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{error}</p>
                {conflicts.length > 0 && (
                  <ul className="mt-2 list-inside list-disc">
                    {conflicts.map((item) => (
                      <li key={item.equipment_id}>
                        {item.asset_code} — {item.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin" /> Đang tải phiếu mượn...
          </div>
        ) : visibleRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
            Không tìm thấy phiếu mượn phù hợp.
          </div>
        ) : (
          <div className="space-y-4">
            {visibleRequests.map((request) => (
              <article
                key={request.id}
                className={`rounded-xl border bg-white p-4 shadow-sm sm:p-5 ${
                  request.status === 'OVERDUE' ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-slate-900">Phiếu #{request.id}</h3>
                      <RequestStatusBadge status={request.status as RequestStatus} />
                      {request.status === 'OVERDUE' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <AlertTriangle className="h-3.5 w-3.5" /> Cần ưu tiên xử lý
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-800">
                      {request.borrower_name} <span className="font-normal text-slate-500">({request.student_code})</span>
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{request.purpose}</p>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                      <span>Mượn: {formatDateTimeVi(request.borrow_date)}</span>
                      <span>Hạn trả: {formatDateTimeVi(request.expected_return_date)}</span>
                      {request.approver_name && <span>Người duyệt: {request.approver_name}</span>}
                    </div>
                    {request.reject_reason && (
                      <p className="mt-2 text-sm text-rose-700">Lý do từ chối: {request.reject_reason}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {request.details.map((detail) => (
                        <span
                          key={detail.id}
                          className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200"
                        >
                          <strong>{detail.asset_code}</strong> · {detail.equipment_name}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">
                    {request.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void runAction(`/api/requests/${request.id}/approve`)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" /> Duyệt
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setError('');
                            setRejecting(request);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <X className="h-4 w-4" /> Từ chối
                        </button>
                      </>
                    )}
                    {request.status === 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => beginCheckout(request)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <ClipboardCheck className="h-4 w-4" /> Bàn giao
                      </button>
                    )}
                    {(request.status === 'BORROWED' || request.status === 'OVERDUE') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => beginCheckin(request)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <ClipboardCheck className="h-4 w-4" /> Nghiệm thu trả
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {rejecting && (
        <Modal
          title={`Từ chối phiếu #${rejecting.id}`}
          error={error}
          conflicts={conflicts}
          onClose={() => {
            setRejecting(null);
            setError('');
            setConflicts([]);
          }}
        >
          <form onSubmit={submitReject} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">
              Lý do từ chối <span className="text-rose-600">*</span>
              <textarea
                autoFocus
                required
                rows={4}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-blue-500"
                placeholder="Nhập lý do để thành viên nắm được..."
              />
            </label>
            <ModalActions busy={busy} onCancel={() => setRejecting(null)} submitLabel="Xác nhận từ chối" />
          </form>
        </Modal>
      )}

      {checkout && (
        <Modal
          title={`Bàn giao thiết bị · Phiếu #${checkout.id}`}
          error={error}
          conflicts={conflicts}
          onClose={() => {
            setCheckout(null);
            setError('');
            setConflicts([]);
          }}
        >
          <form onSubmit={submitCheckout} className="space-y-4">
            <p className="text-sm text-slate-600">Ghi nhận tình trạng thực tế của từng thiết bị trước khi giao.</p>
            {checkout.details.map((detail, index) => (
              <div key={detail.id} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-900">{detail.asset_code} · {detail.equipment_name}</p>
                <label className="mt-3 block text-xs font-medium text-slate-600">
                  Tình trạng trước khi giao
                  <input
                    required
                    value={checkoutItems[index]?.condition_before ?? ''}
                    onChange={(event) => updateCheckoutItem(index, { condition_before: event.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
                  />
                </label>
                <label className="mt-3 block text-xs font-medium text-slate-600">
                  Ghi chú
                  <input
                    value={checkoutItems[index]?.note ?? ''}
                    onChange={(event) => updateCheckoutItem(index, { note: event.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
                  />
                </label>
              </div>
            ))}
            <ModalActions busy={busy} onCancel={() => setCheckout(null)} submitLabel="Xác nhận bàn giao" />
          </form>
        </Modal>
      )}

      {checkin && (
        <Modal
          title={`Nghiệm thu trả · Phiếu #${checkin.id}`}
          error={error}
          conflicts={conflicts}
          onClose={() => {
            setCheckin(null);
            setError('');
            setConflicts([]);
          }}
          wide
        >
          <form onSubmit={submitCheckin} className="space-y-4">
            <p className="text-sm text-slate-600">Đánh giá đủ từng thiết bị. Thiết bị hỏng sẽ tự tạo phiếu bảo trì.</p>
            {checkin.details.length === 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                Phiếu này không có thiết bị chi tiết đính kèm. Bấm &ldquo;Xác nhận nghiệm thu&rdquo; để chốt hoàn trả phiếu.
              </div>
            )}
            {checkin.details.map((detail, index) => {
              const item = checkinItems[index];
              return (
                <div key={detail.id} className="rounded-lg border border-slate-200 p-3">
                  <p className="text-sm font-semibold text-slate-900">{detail.asset_code} · {detail.equipment_name}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-medium text-slate-600">
                      Tình trạng thiết bị
                      <select
                        value={item?.condition_status}
                        onChange={(event) =>
                          updateCheckinItem(index, { condition_status: event.target.value as ConditionStatus })
                        }
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm"
                      >
                        <option value="GOOD">Tốt</option>
                        <option value="MINOR_DAMAGE">Hỏng nhẹ</option>
                        <option value="BROKEN">Hỏng nặng</option>
                      </select>
                    </label>
                    <label className="text-xs font-medium text-slate-600">
                      Tình trạng sau khi sử dụng <span className="text-rose-600">*</span>
                      <input
                        required
                        value={item?.condition_after ?? ''}
                        onChange={(event) => updateCheckinItem(index, { condition_after: event.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
                        placeholder="Mô tả tình trạng khi nhận"
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                      Ghi chú
                      <input
                        value={item?.note ?? ''}
                        onChange={(event) => updateCheckinItem(index, { note: event.target.value })}
                        className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
                      />
                    </label>
                    {item?.condition_status === 'BROKEN' && (
                      <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                        Mô tả sự cố bảo trì <span className="text-rose-600">*</span>
                        <textarea
                          required
                          rows={2}
                          value={item.issue_description}
                          onChange={(event) => updateCheckinItem(index, { issue_description: event.target.value })}
                          className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm"
                          placeholder="Mô tả hư hỏng để chuyển sang bảo trì..."
                        />
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
            <ModalActions busy={busy} onCancel={() => setCheckin(null)} submitLabel="Xác nhận nghiệm thu" />
          </form>
        </Modal>
      )}
    </Layout>
  );
}

function Modal({
  title,
  children,
  onClose,
  wide = false,
  error,
  conflicts = [],
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  error?: string;
  conflicts?: EquipmentConflict[];
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-xl bg-white p-5 shadow-xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100" aria-label="Đóng">
            <X className="h-5 w-5" />
          </button>
        </div>
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p>{error}</p>
                {conflicts.length > 0 && (
                  <ul className="mt-2 list-inside list-disc">
                    {conflicts.map((item) => (
                      <li key={item.equipment_id}>
                        {item.asset_code} — {item.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function ModalActions({
  busy,
  onCancel,
  submitLabel,
}: {
  busy: boolean;
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
      <button type="button" disabled={busy} onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
        Hủy
      </button>
      <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
        {busy ? 'Đang xử lý...' : submitLabel}
      </button>
    </div>
  );
}
