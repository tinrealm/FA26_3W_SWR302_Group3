import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function InventoryPage() {
  return (
    <Layout title="Quản lý kho thiết bị">
      <ModulePlaceholder
        partLabel="Phần 2 — Đồng đội 1 (Thủ kho / Manager)"
        title="Quản lý danh sách thiết bị trong kho"
        description="Cho phép Thủ kho thêm mới thiết bị, cập nhật mã tài sản, tình trạng vật lý và trạng thái sẵn sàng trong kho CLB."
        features={[
          'Bảng danh sách thiết bị kèm tìm kiếm và lọc theo danh mục',
          'Thêm thiết bị mới (asset_code duy nhất, category_id, tên, tình trạng)',
          'Cập nhật thông tin & trạng thái thiết bị',
          'Xóa thiết bị (chặn xóa nếu đang có lịch sử mượn hoặc bảo trì)',
        ]}
        endpoints={[
          'GET /api/equipments (đã có)',
          'POST /api/equipments',
          'PUT /api/equipments/:id',
          'DELETE /api/equipments/:id',
        ]}
      />
    </Layout>
  );
}
