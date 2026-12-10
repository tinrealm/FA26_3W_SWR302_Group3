import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, Package, RotateCcw, Wrench } from 'lucide-react';
import { apiFetch, formatDateTimeVi } from '../api/client';
import { Layout } from '../components/Layout';
import { DashboardSummary } from '../types';

const emptySummary: DashboardSummary = {
  equipmentStats: { total: 0, available: 0, borrowed: 0, maintenance: 0 },
  requestStats: { pending: 0, approved: 0, borrowed: 0, overdue: 0 },
  topEquipments: [],
  overdueRequests: [],
  damageHistory: [],
};

const cardClass = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm';
const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSummary = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch<DashboardSummary>('/api/dashboard/summary');
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const resetDemo = async () => {
    if (!window.confirm('Khôi phục dữ liệu demo sẽ xóa dữ liệu hiện tại. Bạn có chắc chắn?')) return;
    setResetting(true);
    setError('');
    setNotice('');
    try {
      await apiFetch<{ message: string }>('/api/dashboard/reset-demo', { method: 'POST' });
      setNotice('Đã khôi phục dữ liệu demo.');
      await loadSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể khôi phục dữ liệu demo.');
    } finally {
      setResetting(false);
    }
  };

  const { equipmentStats, requestStats } = summary;
  const equipmentPercentages = [
    { label: 'Sẵn sàng', value: equipmentStats.available, color: 'bg-emerald-500' },
    { label: 'Đang mượn', value: equipmentStats.borrowed, color: 'bg-amber-500' },
    { label: 'Bảo trì', value: equipmentStats.maintenance, color: 'bg-rose-500' },
  ];
  const requestStatItems: Array<[string, number, string]> = [
    ['Chờ duyệt', requestStats.pending, 'text-amber-700'],
    ['Đã duyệt', requestStats.approved, 'text-indigo-700'],
    ['Đang mượn', requestStats.borrowed, 'text-blue-700'],
    ['Quá hạn', requestStats.overdue, 'text-red-700'],
  ];
  const maxBorrowCount = Math.max(1, ...summary.topEquipments.map((item) => item.borrow_count));

  return (
    <Layout title="Dashboard thống kê tổng quan">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Tổng quan tài sản CLB</h2>
            <p className="mt-1 text-sm text-slate-500">Theo dõi thiết bị, phiếu mượn và các trường hợp cần lưu ý.</p>
          </div>
          <button
            type="button"
            onClick={() => void resetDemo()}
            disabled={resetting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            <RotateCcw className={`h-4 w-4 ${resetting ? 'animate-spin' : ''}`} />
            {resetting ? 'Đang khôi phục...' : 'Khôi phục dữ liệu Demo'}
          </button>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className={cardClass}>
            <div className="flex items-center justify-between text-sm font-medium text-slate-500">
              Tổng thiết bị <Package className="h-5 w-5 text-blue-600" />
            </div>
            <div className="mt-3 text-3xl font-bold text-slate-900">{loading ? '—' : equipmentStats.total}</div>
            <div className="mt-1 text-xs text-slate-500">Tổng số tài sản trong kho</div>
          </article>
          {equipmentPercentages.map((item) => (
            <article key={item.label} className={cardClass}>
              <div className="flex items-center justify-between text-sm font-medium text-slate-500">
                {item.label} <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
              </div>
              <div className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? '—' : `${percent(item.value, equipmentStats.total)}%`}
              </div>
              <div className="mt-1 text-xs text-slate-500">{item.value} thiết bị</div>
            </article>
          ))}
        </section>

        <section className={`${cardClass} space-y-4`}>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            <h3 className="font-bold text-slate-900">Tỷ lệ trạng thái thiết bị</h3>
          </div>
          <div className="flex h-4 overflow-hidden rounded-full bg-slate-100" aria-label="Tỷ lệ trạng thái thiết bị">
            {equipmentPercentages.map((item) => (
              <div
                key={item.label}
                title={`${item.label}: ${percent(item.value, equipmentStats.total)}%`}
                className={item.color}
                style={{ width: `${percent(item.value, equipmentStats.total)}%` }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            {equipmentPercentages.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                {item.label}: {item.value} ({percent(item.value, equipmentStats.total)}%)
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
            {requestStatItems.map(([label, count, color]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">{label}</div>
                <div className={`mt-1 text-xl font-bold ${color}`}>{loading ? '—' : count}</div>
              </div>
            ))}
          </div>
        </section>

        {summary.overdueRequests.length > 0 && (
          <section className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="mb-4 flex items-center gap-2 text-red-800">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-bold">Cảnh báo phiếu quá hạn ({summary.overdueRequests.length})</h3>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {summary.overdueRequests.map((request) => (
                <article key={request.id} className="rounded-lg border border-red-100 bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="font-semibold text-slate-900">{request.borrower_name} <span className="text-sm font-normal text-slate-500">({request.student_code})</span></div>
                    <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">Phiếu #{request.id}</span>
                  </div>
                  <p className="mt-2 text-sm text-red-700">Hạn trả: {formatDateTimeVi(request.expected_return_date)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {request.details.map((detail) => (
                      <span key={detail.id} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
                        {detail.asset_code} · {detail.equipment_name}
                      </span>
                    ))}
                    {request.details.length === 0 && <span className="text-xs text-slate-500">Chưa có thiết bị chi tiết.</span>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="grid gap-6 xl:grid-cols-2">
          <div className={`${cardClass} space-y-4`}>
            <h3 className="font-bold text-slate-900">Top thiết bị được mượn nhiều nhất</h3>
            {summary.topEquipments.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có dữ liệu mượn thiết bị.</p>
            ) : (
              <div className="space-y-4">
                {summary.topEquipments.map((item, index) => (
                  <div key={item.id}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span className="truncate text-slate-700"><span className="mr-2 text-xs text-slate-400">{index + 1}.</span>{item.asset_code} · {item.name}</span>
                      <span className="shrink-0 font-semibold text-slate-900">{item.borrow_count} lượt</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-500" style={{ width: `${(item.borrow_count / maxBorrowCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`${cardClass} space-y-4`}>
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-orange-600" />
              <h3 className="font-bold text-slate-900">Thành viên cần lưu ý</h3>
            </div>
            {summary.damageHistory.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa ghi nhận quá hạn hoặc sự cố thiết bị.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500">
                    <tr><th className="pb-2 font-semibold">Thành viên</th><th className="pb-2 font-semibold">Mã SV</th><th className="pb-2 text-right font-semibold">Số sự cố/quá hạn</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.damageHistory.map((member) => (
                      <tr key={member.user_id}>
                        <td className="py-3 font-medium text-slate-800">{member.full_name}</td>
                        <td className="py-3 text-slate-600">{member.student_code}</td>
                        <td className="py-3 text-right font-semibold text-orange-700">{member.incident_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
