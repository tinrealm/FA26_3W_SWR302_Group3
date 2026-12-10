import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function CategoriesPage() {
  return (
    <Layout title="Quản lý danh mục loại thiết bị">
      <ModulePlaceholder
        partLabel="Phần 3 — Đồng đội 2 (Chủ nhiệm CLB / Admin)"
        title="CRUD Danh mục thiết bị CLB"
        description="Cho phép Chủ nhiệm CLB tạo mới, chỉnh sửa hoặc xóa danh mục phân loại thiết bị (Máy ảnh, Âm thanh, Ánh sáng, Đạo cụ...)."
        features={[
          'Hiển thị danh sách danh mục kèm số lượng thiết bị đang có',
          'Thêm danh mục mới (tên không trùng)',
          'Chỉnh sửa tên và mô tả danh mục',
          'Xóa danh mục (chặn xóa nếu đang có thiết bị thuộc danh mục đó)',
        ]}
        endpoints={[
          'GET /api/categories (đã có)',
          'POST /api/categories',
          'PUT /api/categories/:id',
          'DELETE /api/categories/:id',
        ]}
      />
    </Layout>
  );
}
