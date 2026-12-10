import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  Ban,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { RequestStatusBadge } from '../components/StatusBadge';
import { ApiError, apiFetch, formatDateTimeVi, toDatetimeLocalValue } from '../api/client';
import { BorrowRequest, EquipmentConflict, RequestStatus } from '../types';

const STATUS_TABS: Array<{ key: 'ALL' | RequestStatus; label: string }> = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'OVERDUE', label: 'Quá hạn' },
  { key: 'BORROWED', label: 'Đang mượn' },
  { key: 'APPROVED', label: 'Đã duyệt' },
  { key: 'PENDING', label: 'Chờ duyệt' },
  { key: 'RETURNED', label: 'Đã trả' },
  { key: 'REJECTED', label: 'Từ chối' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

export function MyRequestsPage() {
  const [requests, setRequests] = useState<BorrowRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | RequestStatus>('ALL');

  // Extend modal
  const [extendTarget, setExtendTarget] = useState<BorrowRequest | null>(null);
  const [newReturnDate, setNewReturnDate] = useState('');
  const [extendError, setExtendError] = useState<string | null>(null);
  const [extendConflicts, setExtendConflicts] = useState<EquipmentConflict[]>([]);
  const [extending, setExtending] = useState(false);

  // Report issue modal
  const [reportTarget, setReportTarget] = useState<BorrowRequest | null>(null);
  const [reportEquipmentId, setReportEquipmentId] = useState<number>(0);
  const [issueDescription, setIssueDescription] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ requests: BorrowRequest[] }>('/api/requests/my');
      setRequests(data.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách phiếu mượn.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const filteredRequests = useMemo(() => {
    if (activeTab === 'ALL') return requests;
    return requests.filter((r) => r.status === activeTab);
  }, [requests, activeTab]);

  const handleCancel = async (reqItem: BorrowRequest) => {
    if (!window.confirm(`Bạn chắc chắn muốn hủy phiếu mượn #${reqItem.id}?`)) return;
    try {
      await apiFetch(`/api/requests/${reqItem.id}/cancel`, { method: 'PATCH' });
      setToast(`Đã hủy phiếu mượn #${reqItem.id}.`);
      void loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể hủy phiếu mượn.');
    }
  };

  const openExtendModal = (reqItem: BorrowRequest) => {
    setExtendTarget(reqItem);
    const current = new Date(reqItem.expected_return_date);
    const suggested = new Date(Math.max(current.getTime(), Date.now()) + 24 * 60 * 60 * 1000);
    setNewReturnDate(toDatetimeLocalValue(suggested));
    setExtendError(null);
    setExtendConflicts([]);
  };

  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendTarget) return;
    setExtending(true);
    setExtendError(null);
    setExtendConflicts([]);
    try {
      await apiFetch(`/api/requests/${extendTarget.id}/extend`, {
        method: 'PATCH',
        body: JSON.stringify({
          expected_return_date: new Date(newReturnDate).toISOString(),
        }),
      });
      setToast(`Đã gia hạn phiếu mượn #${extendTarget.id} thành công.`);
      setExtendTarget(null);
      void loadRequests();
    } catch (err) {
      if (err instanceof ApiError) {
        setExtendError(err.message);
        setExtendConflicts(err.data.conflicts || []);
      } else {
        setExtendError('Không thể gia hạn phiếu mượn.');
      }
    } finally {
      setExtending(false);
    }
  };

  const openReportModal = (reqItem: BorrowRequest) => {
    setReportTarget(reqItem);
    setReportEquipmentId(reqItem.details[0]?.equipment_id || 0);
    setIssueDescription('');
    setReportError(null);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReporting(true);
    setReportError(null);
    try {
      await apiFetch('/api/maintenance/report', {
        method: 'POST',
        body: JSON.stringify({
          equipment_id: reportEquipmentId,
          issue_description: issueDescription,
        }),
      });
      setToast('Đã gửi báo cáo sự cố thiết bị cho Thủ kho.');
      setReportTarget(null);
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Không thể gửi báo cáo sự cố.');
    } finally {
      setReporting(false);
    }
  };

  return (
    <Layout title="Phiếu mượn của tôi">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.key === 'ALL'
                ? requests.length
                : requests.filter((r) => r.status === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  activeTab === tab.key
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <Link
          to="/catalog"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Đăng ký mượn mới
        </Link>
      </div>

      {toast && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-emerald-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Không có phiếu mượn nào ở trạng thái này.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((reqItem) => (
            <div
              key={reqItem.id}
              className={`bg-white rounded-2xl border shadow-sm p-5 space-y-4 ${
                reqItem.status === 'OVERDUE' ? 'border-red-300 ring-1 ring-red-100' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">Phiếu mượn #{reqItem.id}</span>
                    <RequestStatusBadge status={reqItem.status} />
                  </div>
                  <p className="text-sm text-slate-700 font-medium">{reqItem.purpose}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {reqItem.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(reqItem)}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Hủy phiếu
                    </button>
                  )}

                  {['BORROWED', 'OVERDUE'].includes(reqItem.status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => openExtendModal(reqItem)}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Gia hạn trả
                      </button>
                      {reqItem.details.length > 0 && (
                        <button
                          type="button"
                          onClick={() => openReportModal(reqItem)}
                          className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          Báo cáo sự cố
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Alerts */}
              {reqItem.status === 'REJECTED' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                  <AlertOctagon className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Lý do từ chối:</span>{' '}
                    {reqItem.reject_reason || 'Không có lý do cụ thể.'}
                  </div>
                </div>
              )}

              {reqItem.status === 'OVERDUE' && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Phiếu mượn đã quá hạn trả! Vui lòng hoàn trả thiết bị cho Thủ kho hoặc gửi yêu cầu gia hạn.
                  </span>
                </div>
              )}

              {/* Timestamps */}
              <div className="grid sm:grid-cols-3 gap-3 text-xs bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <div>
                  <span className="text-slate-500 block">Thời gian mượn</span>
                  <span className="font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatDateTimeVi(reqItem.borrow_date)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Hạn dự kiến trả</span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {formatDateTimeVi(reqItem.expected_return_date)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {reqItem.actual_return_date ? 'Ngày trả thực tế' : 'Người duyệt'}
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {reqItem.actual_return_date
                      ? formatDateTimeVi(reqItem.actual_return_date)
                      : reqItem.approver_name || 'Chưa duyệt'}
                  </span>
                </div>
              </div>

              {/* Equipment list */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Thiết bị trong phiếu ({reqItem.details.length})
                </div>
                {reqItem.details.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Không có chi tiết thiết bị đính kèm.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {reqItem.details.map((d) => (
                      <div key={d.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white">
                        <div>
                          <span className="text-xs font-mono font-semibold text-blue-700 mr-2">
                            {d.asset_code}
                          </span>
                          <span className="text-sm font-medium text-slate-900">{d.equipment_name}</span>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Trước khi giao: {d.condition_before || '—'}
                            {d.condition_after ? ` • Khi trả: ${d.condition_after}` : ''}
                            {d.note ? ` • Ghi chú: ${d.note}` : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Extend Modal */}
      {extendTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Gia hạn trả — Phiếu #{extendTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setExtendTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg">
              Hạn trả hiện tại:{' '}
              <span className="font-semibold">{formatDateTimeVi(extendTarget.expected_return_date)}</span>
            </div>

            {extendError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-1">
                <div className="font-semibold">{extendError}</div>
                {extendConflicts.map((c) => (
                  <div key={c.equipment_id}>
                    • [{c.asset_code}] {c.reason}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleExtendSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thời gian trả mới
                </label>
                <input
                  type="datetime-local"
                  required
                  value={newReturnDate}
                  onChange={(e) => setNewReturnDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExtendTarget(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={extending}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {extending ? 'Đang kiểm tra...' : 'Xác nhận gia hạn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Issue Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Báo cáo sự cố — Phiếu #{reportTarget.id}
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reportError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {reportError}
              </div>
            )}

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Thiết bị gặp sự cố
                </label>
                <select
                  value={reportEquipmentId}
                  onChange={(e) => setReportEquipmentId(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {reportTarget.details.map((d) => (
                    <option key={d.equipment_id} value={d.equipment_id}>
                      [{d.asset_code}] {d.equipment_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả lỗi / hư hỏng
                </label>
                <textarea
                  required
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="VD: Micro bị rè sóng, hết pin sạc hoặc kẹt nút chụp..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportTarget(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {reporting ? 'Đang gửi...' : 'Gửi báo cáo sự cố'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
