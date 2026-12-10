CREATE DATABASE ClubEquipmentDB;
GO
USE ClubEquipmentDB;
GO

-- 1. Bảng Users (Thành viên, Thủ kho, Chủ nhiệm)
CREATE TABLE users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    student_code VARCHAR(20) NOT NULL UNIQUE,
    full_name NVARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Để demo nhanh có thể lưu plain text hoặc MD5/BCrypt
    phone VARCHAR(15),
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MEMBER', 'MANAGER', 'ADMIN')),
    is_active BIT NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT GETDATE()
);

-- 2. Bảng Categories (Danh mục thiết bị)
CREATE TABLE categories (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(100) NOT NULL UNIQUE,
    description NVARCHAR(255)
);

-- 3. Bảng Equipments (Kho thiết bị)
CREATE TABLE equipments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    category_id INT NOT NULL FOREIGN KEY REFERENCES categories(id),
    asset_code VARCHAR(50) NOT NULL UNIQUE,
    name NVARCHAR(150) NOT NULL,
    image_url VARCHAR(255),
    condition_status VARCHAR(20) NOT NULL DEFAULT 'GOOD' CHECK (condition_status IN ('GOOD', 'MINOR_DAMAGE', 'BROKEN')),
    availability_status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (availability_status IN ('AVAILABLE', 'BORROWED', 'MAINTENANCE'))
);

-- 4. Bảng Borrow Requests (Phiếu mượn)
CREATE TABLE borrow_requests (
    id INT IDENTITY(1,1) PRIMARY KEY,
    user_id INT NOT NULL FOREIGN KEY REFERENCES users(id),
    approved_by INT NULL FOREIGN KEY REFERENCES users(id),
    purpose NVARCHAR(500) NOT NULL,
    borrow_date DATETIME NOT NULL,
    expected_return_date DATETIME NOT NULL,
    actual_return_date DATETIME NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'BORROWED', 'RETURNED', 'OVERDUE')),
    reject_reason NVARCHAR(255) NULL,
    created_at DATETIME DEFAULT GETDATE()
);

-- 5. Bảng Borrow Details (Chi tiết thiết bị trong từng phiếu)
CREATE TABLE borrow_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    request_id INT NOT NULL FOREIGN KEY REFERENCES borrow_requests(id) ON DELETE CASCADE,
    equipment_id INT NOT NULL FOREIGN KEY REFERENCES equipments(id),
    condition_before NVARCHAR(150) DEFAULT N'Nguyên vẹn, hoạt động tốt',
    condition_after NVARCHAR(150) NULL,
    note NVARCHAR(255) NULL
);

-- 6. Bảng Maintenance Logs (Lịch sử hỏng hóc & bảo trì)
CREATE TABLE maintenance_logs (
    id INT IDENTITY(1,1) PRIMARY KEY,
    equipment_id INT NOT NULL FOREIGN KEY REFERENCES equipments(id),
    reported_by INT NOT NULL FOREIGN KEY REFERENCES users(id),
    issue_description NVARCHAR(500) NOT NULL,
    cost DECIMAL(12, 2) DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
    created_at DATETIME DEFAULT GETDATE()
);
GO

-- =============================================
-- SEED DATA (DỮ LIỆU MẪU PHỤC VỤ DEMO 4 MAIN FLOWS)
-- =============================================

-- Thêm 4 tài khoản test (Mật khẩu demo: 123456)
INSERT INTO users (student_code, full_name, email, password_hash, phone, role) VALUES
('SE180001', N'Nguyễn Văn Chủ Nhiệm', 'admin@club.edu.vn', '123456', '0901111111', 'ADMIN'),
('SE180002', N'Trần Thị Thủ Kho', 'manager@club.edu.vn', '123456', '0902222222', 'MANAGER'),
('SE180003', N'Lê Hoàng Thành Viên', 'member1@club.edu.vn', '123456', '0903333333', 'MEMBER'),
('SE180004', N'Phạm Minh Tuấn', 'member2@club.edu.vn', '123456', '0904444444', 'MEMBER');

-- Thêm 4 danh mục
INSERT INTO categories (name, description) VALUES
(N'Máy ảnh & Quay phim', N'Body máy ảnh, ống kính, gimbal, chân máy'),
(N'Âm thanh', N'Loa kéo, micro không dây, mixer, dây cáp âm thanh'),
(N'Ánh sáng', N'Đèn LED studio, softbox, đèn chiếu sân khấu'),
(N'Đạo cụ & Sự kiện', N'Standee, bộ đàm, bảng tên, phông bạt');

-- Thêm 8 thiết bị
INSERT INTO equipments (category_id, asset_code, name, image_url, condition_status, availability_status) VALUES
(1, 'CAM-01', N'Máy ảnh Sony Alpha A6400 + Kit 16-50mm', 'https://placehold.co/400x300?text=Sony+A6400', 'GOOD', 'AVAILABLE'),
(1, 'CAM-02', N'Gimbal DJI Ronin SC', 'https://placehold.co/400x300?text=DJI+Ronin+SC', 'GOOD', 'BORROWED'),
(2, 'AUD-01', N'Loa kéo di động JBL PartyBox 310', 'https://placehold.co/400x300?text=JBL+PartyBox', 'GOOD', 'AVAILABLE'),
(2, 'AUD-02', N'Bộ 2 Micro không dây Shure BLX288', 'https://placehold.co/400x300?text=Micro+Shure', 'GOOD', 'BORROWED'),
(3, 'LGT-01', N'Đèn LED Studio Godox SL60W', 'https://placehold.co/400x300?text=Godox+SL60W', 'MINOR_DAMAGE', 'AVAILABLE'),
(3, 'LGT-02', N'Bộ Softbox bát giác 80cm', 'https://placehold.co/400x300?text=Softbox+80cm', 'GOOD', 'AVAILABLE'),
(4, 'EVT-01', N'Bộ 4 máy bộ đàm Motorola GP-328', 'https://placehold.co/400x300?text=Walkie+Talkie', 'BROKEN', 'MAINTENANCE'),
(4, 'EVT-02', N'Khung Standee chữ X cỡ lớn', 'https://placehold.co/400x300?text=Standee+X', 'GOOD', 'AVAILABLE');

-- Thêm các phiếu mượn mẫu ở nhiều trạng thái khác nhau
-- Phiếu 1: Đang mượn (Dùng để demo Main Flow 2 - Check-in & Báo hỏng)
INSERT INTO borrow_requests (user_id, approved_by, purpose, borrow_date, expected_return_date, status) VALUES
(3, 2, N'Quay video giới thiệu CLB kỳ Fall', DATEADD(day, -2, GETDATE()), DATEADD(day, 1, GETDATE()), 'BORROWED');

INSERT INTO borrow_details (request_id, equipment_id, condition_before) VALUES
(1, 2, N'Nguyên vẹn, kèm hộp đựng và cáp sạc'),
(1, 4, N'Nguyên vẹn, đủ 2 tay mic và đầu thu');

-- Phiếu 2: Chờ duyệt (Dùng để demo Main Flow 1 & 3 - Duyệt hoặc Từ chối)
INSERT INTO borrow_requests (user_id, approved_by, purpose, borrow_date, expected_return_date, status) VALUES
(4, NULL, N'Tổ chức Workshop chia sẻ kỹ năng thiết kế', DATEADD(day, 1, GETDATE()), DATEADD(day, 3, GETDATE()), 'PENDING');

INSERT INTO borrow_details (request_id, equipment_id, condition_before) VALUES
(2, 1, N'Nguyên vẹn'),
(2, 3, N'Nguyên vẹn');

-- Phiếu 3: Quá hạn (Dùng để demo Main Flow 4 - Cảnh báo quá hạn trên Dashboard)
INSERT INTO borrow_requests (user_id, approved_by, purpose, borrow_date, expected_return_date, status) VALUES
(4, 2, N'Chụp ảnh kỷ yếu nhóm', DATEADD(day, -5, GETDATE()), DATEADD(day, -1, GETDATE()), 'OVERDUE');

-- Thêm 1 lịch sử bảo trì mẫu cho bộ đàm EVT-01
INSERT INTO maintenance_logs (equipment_id, reported_by, issue_description, cost, status) VALUES
(7, 2, N'Hỏng loa ngoài 1 chiếc bộ đàm, cần thay linh kiện', 250000, 'IN_PROGRESS');
GO