import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function AdminDashboardPage() {
  return (
    <Layout title="Dashboard thống kê tổng quan">
      <ModulePlaceholder
        partLabel="Phần 3 — Đồng đội 2 (Chủ nhiệm CLB / Admin)"
        title="Báo cáo thống kê & Cảnh báo quá hạn"
        description="Cung cấp góc nhìn tổng quan cho Ban chủ nhiệm CLB về tỷ lệ thiết bị sẵn sàng/đang mượn/bảo trì, top thiết bị mượn nhiều và danh sách cảnh báo quá hạn hoặc làm hỏng đồ."
        features={[
          'Thống kê tỷ lệ thiết bị AVAILABLE / BORROWED / MAINTENANCE',
          'Thống kê số phiếu theo trạng thái & cảnh báo OVERDUE nổi bật',
          'Bảng Top thiết bị được mượn nhiều nhất',
          'Danh sách thành viên đang giữ đồ quá hạn hoặc có lịch sử làm hỏng thiết bị',
          'Nút Reset dữ liệu mẫu phục vụ demo nhiều lần',
        ]}
        endpoints={[
          'GET /api/dashboard/summary',
          'POST /api/dashboard/reset-demo',
        ]}
      />
    </Layout>
  );
}
