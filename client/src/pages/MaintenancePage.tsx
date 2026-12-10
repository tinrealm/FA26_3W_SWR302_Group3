import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function MaintenancePage() {
  return (
    <Layout title="Quản lý bảo trì & hư hỏng">
      <ModulePlaceholder
        partLabel="Phần 2 — Đồng đội 1 (Thủ kho / Manager)"
        title="Theo dõi sự cố & Hoàn tất bảo trì thiết bị"
        description="Quản lý các phiếu bảo trì được tạo tự động khi Check-in thiết bị hỏng hoặc khi Thành viên báo cáo sự cố."
        features={[
          'Danh sách nhật ký bảo trì (IN_PROGRESS / COMPLETED)',
          'Tạo phiếu bảo trì thủ công cho thiết bị',
          'Cập nhật chi phí sửa chữa (cost) và chuyển trạng thái COMPLETED',
          'Khi COMPLETED: tự động khôi phục thiết bị về AVAILABLE + GOOD',
        ]}
        endpoints={[
          'GET /api/maintenance',
          'POST /api/maintenance',
          'PATCH /api/maintenance/:id',
        ]}
      />
    </Layout>
  );
}
