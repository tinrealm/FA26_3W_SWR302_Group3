import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function ManagerRequestsPage() {
  return (
    <Layout title="Duyệt phiếu & Giao nhận (Check-out / Check-in)">
      <ModulePlaceholder
        partLabel="Phần 2 — Đồng đội 1 (Thủ kho / Manager)"
        title="Quản lý duyệt phiếu, Bàn giao & Nghiệm thu trả đồ"
        description="Trang này sẽ xử lý toàn bộ vòng đời phiếu mượn phía Thủ kho: ưu tiên phiếu quá hạn, duyệt/từ chối kèm lý do, Check-out khóa thiết bị, và Check-in tự động kích hoạt bảo trì khi phát hiện hư hỏng."
        features={[
          'Danh sách toàn bộ phiếu mượn (đưa OVERDUE lên đầu)',
          'Duyệt (Approve) có kiểm tra trùng lịch & Từ chối (Reject) bắt buộc lý do',
          'Bàn giao (Check-out): ghi condition_before & khóa thiết bị BORROWED',
          'Nghiệm thu (Check-in): đánh giá từng thiết bị GOOD / MINOR_DAMAGE / BROKEN',
          'Tự động chuyển MAINTENANCE + tạo maintenance_logs khi BROKEN',
        ]}
        endpoints={[
          'GET /api/requests',
          'PATCH /api/requests/:id/approve',
          'PATCH /api/requests/:id/reject',
          'PATCH /api/requests/:id/checkout',
          'PATCH /api/requests/:id/checkin',
        ]}
      />
    </Layout>
  );
}
