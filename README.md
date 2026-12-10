# Club Equipment Management System — FA26 SWR302 Group 3

Ứng dụng web **Quản lý Mượn Trả Thiết Bị CLB** hỗ trợ số hóa quy trình tra cứu thiết bị, đăng ký mượn (kiểm tra trùng lịch tự động), duyệt phiếu, bàn giao (Check-out), nghiệm thu (Check-in & tự động tạo bảo trì) và thống kê cho Ban chủ nhiệm CLB.

---

## Kiến trúc & Chia 3 phần làm việc nhóm

| Phần | Phụ trách | Phạm vi Backend | Phạm vi Frontend | Trạng thái |
|---|---|---|---|---|
| **Phần 1** | Thành viên chính (Setup + Member Flow) | SQLite 6 bảng + Seed, Auth JWT, `borrowService`, `categories` GET, `equipments` GET + schedule, `requests` (`/my`, tạo phiếu, hủy, gia hạn), `maintenance/report` | `LoginPage`, `Layout`, `CatalogPage` (lọc + giỏ mượn + check trùng lịch), `MyRequestsPage` (hủy, gia hạn, báo hỏng) | **Đã hoàn thiện** |
| **Phần 2** | Đồng đội 1 (Manager / Thủ kho Flow) | `managerRequests.ts`, `equipmentsManage.ts`, `maintenanceManage.ts` | `ManagerRequestsPage.tsx`, `InventoryPage.tsx`, `MaintenancePage.tsx` | **Đang chờ triển khai (xem `PROMPTS_FOR_TEAMMATES.md`)** |
| **Phần 3** | Đồng đội 2 (Admin / Chủ nhiệm Flow) | `dashboard.ts`, `users.ts`, `categoriesAdmin.ts` | `AdminDashboardPage.tsx`, `CategoriesPage.tsx`, `UsersPage.tsx` | **Đang chờ triển khai (xem `PROMPTS_FOR_TEAMMATES.md`)** |

---

## Yêu cầu môi trường & Cài đặt

- **Node.js >= 22.13** (dự án dùng `node:sqlite` tích hợp sẵn của Node 24, **không cần cài SQL Server hay Docker**).
- Lần đầu clone repo về máy, chạy:

```bash
npm run install:all
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:3001`

### Lưu ý về Database (SQLite tự đồng bộ khi push GitHub)
- Khi chạy server lần đầu, file SQLite `server/data/club_equipment.db` (được `.gitignore` bỏ qua) sẽ tự động tạo đủ 6 bảng và nạp sẵn **Seed Data** giống 100% file `ClubEquipmentDB.sql`.
- Mọi thành viên pull code từ GitHub về chỉ cần `npm run install:all` rồi `npm run dev` là có ngay dữ liệu mẫu giống hệt nhau để code và demo.

---

## Tài khoản Demo (Mật khẩu chung: `123456`)

| Vai trò | Email | Mã SV | Ghi chú dữ liệu mẫu |
|---|---|---|---|
| **ADMIN** (Chủ nhiệm CLB) | `admin@club.edu.vn` | `SE180001` | Toàn quyền + Dashboard + Users + Categories |
| **MANAGER** (Thủ kho) | `manager@club.edu.vn` | `SE180002` | Duyệt phiếu, Check-out/in, Kho, Bảo trì |
| **MEMBER 1** | `member1@club.edu.vn` | `SE180003` | Đang giữ Phiếu #1 (`BORROWED`: `CAM-02`, `AUD-02`) |
| **MEMBER 2** | `member2@club.edu.vn` | `SE180004` | Có Phiếu #2 (`PENDING`) và Phiếu #3 (`OVERDUE`) |

---

## Kiểm tra build & kiểu dữ liệu

```bash
npm run typecheck
npm run build
```
