# Hướng dẫn & Prompt giao việc cho 2 Đồng đội (AI-Assisted)

Repo đã được thiết kế sẵn **khung Phần 1 (Core + DB + Auth + Member Flow)** và tách sẵn **file stub riêng cho Phần 2 và Phần 3** để 2 đồng đội code song song mà **không bị conflict Git** với Phần 1 hay với nhau.

> **Quy trình khuyên dùng cho đồng đội:**
> 1. `git pull origin main` và tạo nhánh riêng (`git checkout -b feat/part2-manager` hoặc `feat/part3-admin`).
> 2. Chạy `npm run install:all` để cài thư viện.
> 3. Copy nguyên văn **Prompt tương ứng** bên dưới dán vào AI coding assistant (Cursor / Copilot / Antigravity / Claude Code...) mở tại thư mục repo này.
> 4. Sau khi AI làm xong, test trên `http://localhost:5173` và chạy `npm run typecheck` + `npm run build` rồi mở Pull Request về `main`.

---

## PROMPT 1 — Dành cho Đồng đội làm Phần 2 (Manager / Thủ kho Flow)

```text
Bạn là kỹ sư phần mềm đang phát triển tiếp **Phần 2 (Luồng Thủ kho / Manager)** trong dự án **Club Equipment Management System** (SWR302 Group 3).
Hãy đọc trước các file nền tảng đã có sẵn để hiểu convention, database và API helpers:
- `ClubEquipmentDB.sql` & `FA26_3W_SWR302_Group3.docx` (đặc biệt Main Flow 1, 2, 3, 4)
- `server/src/db/database.ts` (`db`, `runInTransaction`, `syncOverdueRequests`)
- `server/src/middleware/auth.ts` (`authenticate`, `authorizeRoles`)
- `server/src/services/borrowService.ts` (`checkEquipmentConflicts`, `attachDetailsToRequests`)
- `server/src/index.ts` (xem cách các router đã được mount sẵn)
- `client/src/types/index.ts`, `client/src/api/client.ts` (`apiFetch`, `ApiError`, `formatDateTimeVi`), `client/src/components/Layout.tsx`, `client/src/components/StatusBadge.tsx`

### PHẠM VI FILE ĐƯỢC PHÉP SỬA (CHỈ sửa đúng các file stub của Phần 2 dưới đây, KHÔNG sửa file của Phần 1 hay Phần 3):
**Backend:**
1. `server/src/routes/managerRequests.ts` (đã mount tại `/api/requests` sau `requestsRouter`)
2. `server/src/routes/equipmentsManage.ts` (đã mount tại `/api/equipments` sau `equipmentsRouter`)
3. `server/src/routes/maintenanceManage.ts` (đã mount tại `/api/maintenance` sau `maintenanceReportRouter`)

**Frontend:**
4. `client/src/pages/ManagerRequestsPage.tsx` (route `/manager/requests`)
5. `client/src/pages/InventoryPage.tsx` (route `/manager/inventory`)
6. `client/src/pages/MaintenancePage.tsx` (route `/manager/maintenance`)

### YÊU CẦU CHI TIẾT BACKEND (dùng `node:sqlite`, `runInTransaction`, `syncOverdueRequests`, `authorizeRoles('MANAGER', 'ADMIN')`):

1. **`server/src/routes/managerRequests.ts`:**
   - `GET /` (tức `GET /api/requests`):
     - Gọi `syncOverdueRequests()`.
     - Hỗ trợ filter query `?status=` và `?search=` (tìm theo tên/mã SV người mượn hoặc mục đích).
     - Join `users` lấy `borrower_name`, `student_code`, `approver_name`.
     - Sắp xếp ưu tiên `OVERDUE` lên đầu tiên (`CASE status WHEN 'OVERDUE' THEN 0 WHEN 'PENDING' THEN 1 WHEN 'APPROVED' THEN 2 WHEN 'BORROWED' THEN 3 ELSE 4 END, datetime(created_at) DESC`).
     - Dùng `attachDetailsToRequests(rows)` để trả về `{ requests }`.
   - `PATCH /:id/approve`:
     - Chỉ duyệt phiếu đang `PENDING`.
     - Lấy danh sách `equipment_id` từ `borrow_details`, gọi `checkEquipmentConflicts(equipmentIds, req.borrow_date, req.expected_return_date, req.id)`. Nếu trùng lịch hoặc có thiết bị đang `MAINTENANCE`/`BROKEN`, trả về `409` kèm `{ message, conflicts }`.
     - Cập nhật `status = 'APPROVED'`, `approved_by = req.user.id`.
   - `PATCH /:id/reject`:
     - Chỉ từ chối phiếu đang `PENDING`.
     - Bắt buộc `reject_reason` không rỗng (nếu rỗng trả `400`).
     - Cập nhật `status = 'REJECTED'`, `approved_by = req.user.id`, `reject_reason`.
   - `PATCH /:id/checkout` (Bàn giao thực tế — Main Flow 1):
     - Chỉ cho phép khi phiếu đang `APPROVED`.
     - Nhận body `{ items?: Array<{ detail_id: number; condition_before: string; note?: string }> }`.
     - Thực thi trong `runInTransaction`:
       - Kiểm tra lại các thiết bị trong phiếu vẫn đang `AVAILABLE` và không `BROKEN` (nếu không thì throw/rollback và trả `409`).
       - Cập nhật `condition_before`, `note` vào `borrow_details`.
       - Cập nhật `borrow_requests` sang `status = 'BORROWED'`.
       - Cập nhật toàn bộ `equipments` thuộc phiếu sang `availability_status = 'BORROWED'`.
   - `PATCH /:id/checkin` (Nghiệm thu trả đồ — Main Flow 2):
     - Chỉ cho phép khi phiếu đang `BORROWED` hoặc `OVERDUE`.
     - Nhận body `{ items: Array<{ equipment_id: number; condition_status: 'GOOD' | 'MINOR_DAMAGE' | 'BROKEN'; condition_after: string; note?: string; issue_description?: string }> }`.
     - Thực thi trong `runInTransaction`:
       - Cập nhật `condition_after`, `note` trong `borrow_details`.
       - Nếu thiết bị là `BROKEN`:
         - Cập nhật `equipments`: `condition_status = 'BROKEN'`, `availability_status = 'MAINTENANCE'`.
         - Tự động INSERT vào `maintenance_logs` (`equipment_id`, `reported_by = req.user.id`, `issue_description = issue_description || condition_after || 'Phát hiện hư hỏng khi Check-in'`, `cost = 0`, `status = 'IN_PROGRESS'`).
       - Nếu thiết bị là `GOOD` hoặc `MINOR_DAMAGE`:
         - Cập nhật `equipments`: `condition_status = item.condition_status`, `availability_status = 'AVAILABLE'`.
       - Cập nhật `borrow_requests`: `status = 'RETURNED'`, `actual_return_date = new Date().toISOString()`.

2. **`server/src/routes/equipmentsManage.ts`:**
   - `POST /`: Tạo thiết bị mới (`category_id`, `asset_code`, `name`, `condition_status`, `availability_status`, `image_url`). Validate `asset_code` duy nhất (nếu trùng trả `409`), `category_id` tồn tại.
   - `PUT /:id`: Cập nhật thiết bị (validate tồn tại, không trùng `asset_code` với thiết bị khác).
   - `DELETE /:id`: Xóa thiết bị; nếu thiết bị đã có trong `borrow_details` hoặc `maintenance_logs` thì trả `400` với thông báo rõ ràng thay vì crash lỗi khóa ngoại.

3. **`server/src/routes/maintenanceManage.ts`:**
   - `GET /`: Lấy danh sách `maintenance_logs` join `equipments` (`asset_code`, `name`) và `users` (`full_name AS reporter_name`), sắp xếp `IN_PROGRESS` lên trước, mới nhất trước.
   - `POST /`: Tạo phiếu bảo trì thủ công (`equipment_id`, `issue_description`, `cost`), đồng thời chuyển `equipments.availability_status = 'MAINTENANCE'` trong `runInTransaction`.
   - `PATCH /:id`: Cập nhật `issue_description`, `cost`, `status` (`IN_PROGRESS` | `COMPLETED`). Khi chuyển sang `COMPLETED`, thực thi trong `runInTransaction` tự động khôi phục thiết bị tương ứng về `availability_status = 'AVAILABLE'` và `condition_status = 'GOOD'` (nếu không còn phiếu `IN_PROGRESS` nào khác của thiết bị đó).

### YÊU CẦU CHI TIẾT FRONTEND (React + TypeScript + Tailwind CSS + Lucide Icons, tiếng Việt đồng bộ với Phần 1):

1. **`client/src/pages/ManagerRequestsPage.tsx`:**
   - Tabs lọc trạng thái (`ALL`, `OVERDUE`, `PENDING`, `APPROVED`, `BORROWED`, `RETURNED`, `REJECTED`), hiển thị số lượng từng tab và ô tìm kiếm.
   - Nổi bật cảnh báo đỏ cho các phiếu `OVERDUE` ở đầu danh sách.
   - Nút hành động theo đúng trạng thái:
     - `PENDING`: nút **Duyệt** (hiển thị lỗi xung đột `conflicts` nếu trả 409) & nút **Từ chối** (mở modal bắt buộc nhập `reject_reason`).
     - `APPROVED`: nút **Bàn giao (Check-out)** mở modal cho nhập `condition_before` và `note` cho từng thiết bị trong phiếu.
     - `BORROWED` hoặc `OVERDUE`: nút **Nghiệm thu trả (Check-in)** mở modal liệt kê từng thiết bị để Thủ kho chọn tình trạng (`GOOD` / `MINOR_DAMAGE` / `BROKEN`), nhập `condition_after`, `note`, và nếu chọn `BROKEN` thì hiện thêm ô nhập `issue_description` (bắt buộc) để tự động đẩy vào bảo trì.
2. **`client/src/pages/InventoryPage.tsx`:**
   - Bảng quản lý kho thiết bị (lọc danh mục, trạng thái, tìm kiếm) + nút **Thêm thiết bị**, **Sửa**, **Xóa**.
   - Dùng `AvailabilityBadge`, `ConditionBadge` từ `../components/StatusBadge`.
3. **`client/src/pages/MaintenancePage.tsx`:**
   - Bảng nhật ký bảo trì (lọc `IN_PROGRESS` / `COMPLETED`), nút **Tạo phiếu bảo trì mới**, và nút **Cập nhật / Hoàn tất sửa chữa** (nhập chi phí VNĐ và bấm hoàn tất để thiết bị tự mở lại trạng thái Sẵn sàng).

### KIỂM TRA BẮT BUỘC SAU KHI CODE XONG:
- Chạy `npm run typecheck` và `npm run build` đảm bảo 0 lỗi.
- Đăng nhập tài khoản `manager@club.edu.vn` / `123456` và kiểm thử đủ cả 4 Main Flows (duyệt Phiếu #2, từ chối kèm lý do, check-out, check-in Phiếu #1 với 1 thiết bị `GOOD` và 1 thiết bị `BROKEN`, hoàn tất bảo trì `EVT-01`).
```

---

## PROMPT 2 — Dành cho Đồng đội làm Phần 3 (Admin / Chủ nhiệm CLB Flow)

```text
Bạn là kỹ sư phần mềm đang phát triển tiếp **Phần 3 (Luồng Chủ nhiệm CLB / Admin)** trong dự án **Club Equipment Management System** (SWR302 Group 3).
Hãy đọc trước các file nền tảng đã có sẵn để hiểu convention, database và API helpers:
- `ClubEquipmentDB.sql` & `FA26_3W_SWR302_Group3.docx` (đặc biệt Main Flow 4 và mục Admin)
- `server/src/db/database.ts` (`db`, `syncOverdueRequests`)
- `server/src/db/seed.ts` (`resetAndSeedDemoData`)
- `server/src/middleware/auth.ts` (`authenticate`, `authorizeRoles`)
- `server/src/services/borrowService.ts` (`attachDetailsToRequests`)
- `server/src/index.ts` (xem cách các router đã được mount sẵn)
- `client/src/types/index.ts` (xem sẵn interface `DashboardSummary`, `Category`, `User`), `client/src/api/client.ts`, `client/src/context/AuthContext.tsx`, `client/src/components/Layout.tsx`, `client/src/components/StatusBadge.tsx`

### PHẠM VI FILE ĐƯỢC PHÉP SỬA (CHỈ sửa đúng các file stub của Phần 3 dưới đây, KHÔNG sửa file của Phần 1 hay Phần 2):
**Backend:**
1. `server/src/routes/dashboard.ts` (đã mount tại `/api/dashboard`)
2. `server/src/routes/users.ts` (đã mount tại `/api/users`)
3. `server/src/routes/categoriesAdmin.ts` (đã mount tại `/api/categories` sau `categoriesRouter`)

**Frontend:**
4. `client/src/pages/AdminDashboardPage.tsx` (route `/admin/dashboard`)
5. `client/src/pages/CategoriesPage.tsx` (route `/admin/categories`)
6. `client/src/pages/UsersPage.tsx` (route `/admin/users`)

### YÊU CẦU CHI TIẾT BACKEND (dùng `node:sqlite`, `bcryptjs`, `authorizeRoles('ADMIN')`):

1. **`server/src/routes/dashboard.ts`:**
   - `GET /summary` (tức `GET /api/dashboard/summary`):
     - Gọi `syncOverdueRequests()` trước khi truy vấn.
     - Trả về JSON khớp đúng type `DashboardSummary` trong `client/src/types/index.ts`:
       - `equipmentStats`: `{ total, available, borrowed, maintenance }` (đếm từ bảng `equipments`).
       - `requestStats`: `{ pending, approved, borrowed, overdue }` (đếm từ bảng `borrow_requests`).
       - `topEquipments`: Top 5 thiết bị được mượn nhiều nhất (`id`, `asset_code`, `name`, `borrow_count`) từ `borrow_details` join `borrow_requests` (loại trừ `REJECTED` và `CANCELLED`).
       - `overdueRequests`: Danh sách các phiếu có `status = 'OVERDUE'` (join `users` lấy `borrower_name`, `student_code`, kèm `attachDetailsToRequests`).
       - `damageHistory`: Danh sách thành viên có lịch sử làm hỏng thiết bị hoặc bị ghi nhận bảo trì/trả hỏng (`user_id`, `student_code`, `full_name`, `incident_count` — đếm từ `borrow_requests` có `borrow_details.condition_after` chứa hư hỏng/kết hợp `maintenance_logs.reported_by` hoặc phiếu `OVERDUE` nếu cần, ưu tiên đếm chính xác các lần trả hỏng hoặc sự cố gắn với người mượn).
   - `POST /reset-demo`:
     - Gọi `resetAndSeedDemoData()` để khôi phục dữ liệu demo chuẩn ban đầu (Main Flow 1-4) khi cần demo lại.

2. **`server/src/routes/categoriesAdmin.ts`:**
   - `POST /`: Tạo danh mục mới (`name`, `description`). Validate `name` không rỗng và không trùng (trùng trả `409`).
   - `PUT /:id`: Cập nhật `name`, `description` (kiểm tra tồn tại và không trùng tên danh mục khác).
   - `DELETE /:id`: Xóa danh mục. Nếu đang có thiết bị thuộc danh mục này trong `equipments` thì trả `400` thông báo không thể xóa danh mục đang có thiết bị.

3. **`server/src/routes/users.ts`:**
   - `GET /`: Trả về danh sách `{ users }` (KHÔNG bao gồm `password_hash`), hỗ trợ lọc theo `?role=` và `?search=` (tên, email, mã SV).
   - `POST /`: Tạo user mới (`student_code`, `full_name`, `email`, `password`, `phone`, `role`). Validate email và `student_code` không trùng (`409`), mã hóa mật khẩu bằng `bcryptjs.hashSync(password, 10)` trước khi lưu.
   - `PATCH /:id/role`: Đổi vai trò (`MEMBER` | `MANAGER` | `ADMIN`). Chặn Admin tự hạ quyền chính mình (`id === req.user.id`).
   - `PATCH /:id/status`: Đổi trạng thái `is_active` (`1` hoặc `0`). Chặn Admin tự khóa chính mình (`id === req.user.id`).

### YÊU CẦU CHI TIẾT FRONTEND (React + TypeScript + Tailwind CSS + Lucide Icons, tiếng Việt đồng bộ với Phần 1):

1. **`client/src/pages/AdminDashboardPage.tsx`:**
   - Header có nút **Khôi phục dữ liệu Demo** (có confirm dialog) gọi `POST /api/dashboard/reset-demo` và reload lại số liệu.
   - Hàng KPI cards: Tổng thiết bị, Sẵn sàng (%), Đang mượn (%), Bảo trì (%), kèm thanh tiến độ trực quan (tỷ lệ phần trăm các trạng thái thiết bị) và số phiếu Chờ duyệt / Đang mượn / Quá hạn.
   - Khu vực cảnh báo nổi bật: Danh sách phiếu **Quá hạn (OVERDUE)** hiển thị tên thành viên, mã SV, thời hạn trả và danh sách thiết bị đang giữ.
   - Biểu đồ thanh ngang (CSS/Tailwind progress bars sạch đẹp, không cần cài thư viện nặng) cho **Top thiết bị được mượn nhiều nhất** và bảng **Thành viên cần lưu ý (Quá hạn / Lịch sử sự cố)**.
2. **`client/src/pages/CategoriesPage.tsx`:**
   - Danh sách danh mục dạng bảng/card hiển thị số lượng thiết bị đang có, nút **Thêm danh mục**, **Sửa**, **Xóa** (hiển thị lỗi rõ ràng nếu server trả `400` khi danh mục còn thiết bị).
3. **`client/src/pages/UsersPage.tsx`:**
   - Tìm kiếm + lọc theo vai trò, bảng danh sách thành viên (dùng `RoleBadge` từ `../components/StatusBadge`).
   - Modal **Thêm thành viên mới** (mã SV, họ tên, email, SĐT, vai trò, mật khẩu).
   - Thao tác trực tiếp trên từng dòng: đổi vai trò (`select` gọi `PATCH /api/users/:id/role`) và nút **Khóa / Mở khóa** tài khoản (`PATCH /api/users/:id/status`), disable thao tác tự khóa/tự đổi quyền trên dòng của chính tài khoản đang đăng nhập (`useAuth().user`).

### KIỂM TRA BẮT BUỘC SAU KHI CODE XONG:
- Chạy `npm run typecheck` và `npm run build` đảm bảo 0 lỗi.
- Đăng nhập tài khoản `admin@club.edu.vn` / `123456` và kiểm thử: Dashboard hiển thị đúng dữ liệu seed (Phiếu #3 `OVERDUE`, tỷ lệ thiết bị), thêm/sửa/xóa danh mục, tạo user mới và đăng nhập thử bằng user vừa tạo.
```
