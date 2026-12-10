import { Layout } from '../components/Layout';
import { ModulePlaceholder } from '../components/ModulePlaceholder';

export function UsersPage() {
  return (
    <Layout title="Quản lý thành viên & phân quyền">
      <ModulePlaceholder
        partLabel="Phần 3 — Đồng đội 2 (Chủ nhiệm CLB / Admin)"
        title="Quản lý tài khoản & Phân quyền (MEMBER / MANAGER / ADMIN)"
        description="Cho phép Chủ nhiệm CLB tạo tài khoản thành viên mới, thay đổi vai trò Thủ kho/Thành viên và khóa hoặc mở khóa tài khoản."
        features={[
          'Danh sách tài khoản thành viên kèm mã sinh viên, vai trò, trạng thái',
          'Tạo tài khoản mới (mã hóa mật khẩu bằng bcryptjs)',
          'Đổi vai trò (MEMBER / MANAGER / ADMIN)',
          'Khóa / Mở khóa tài khoản (chặn tự khóa chính mình)',
        ]}
        endpoints={[
          'GET /api/users',
          'POST /api/users',
          'PATCH /api/users/:id/role',
          'PATCH /api/users/:id/status',
        ]}
      />
    </Layout>
  );
}
