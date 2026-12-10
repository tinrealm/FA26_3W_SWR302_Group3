import { db, initSchema, runInTransaction } from './database';

function offsetIso(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export function seedData(): void {
  runInTransaction(() => {
    const insertUser = db.prepare(
      `INSERT INTO users (student_code, full_name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertUser.run('SE180001', 'Nguyễn Văn Chủ Nhiệm', 'admin@club.edu.vn', '123456', '0901111111', 'ADMIN');
    insertUser.run('SE180002', 'Trần Thị Thủ Kho', 'manager@club.edu.vn', '123456', '0902222222', 'MANAGER');
    insertUser.run('SE180003', 'Lê Hoàng Thành Viên', 'member1@club.edu.vn', '123456', '0903333333', 'MEMBER');
    insertUser.run('SE180004', 'Phạm Minh Tuấn', 'member2@club.edu.vn', '123456', '0904444444', 'MEMBER');

    const insertCategory = db.prepare(
      `INSERT INTO categories (name, description) VALUES (?, ?)`
    );
    insertCategory.run('Máy ảnh & Quay phim', 'Body máy ảnh, ống kính, gimbal, chân máy');
    insertCategory.run('Âm thanh', 'Loa kéo, micro không dây, mixer, dây cáp âm thanh');
    insertCategory.run('Ánh sáng', 'Đèn LED studio, softbox, đèn chiếu sân khấu');
    insertCategory.run('Đạo cụ & Sự kiện', 'Standee, bộ đàm, bảng tên, phông bạt');

    const insertEquipment = db.prepare(
      `INSERT INTO equipments (category_id, asset_code, name, image_url, condition_status, availability_status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertEquipment.run(1, 'CAM-01', 'Máy ảnh Sony Alpha A6400 + Kit 16-50mm', 'https://placehold.co/400x300?text=Sony+A6400', 'GOOD', 'AVAILABLE');
    insertEquipment.run(1, 'CAM-02', 'Gimbal DJI Ronin SC', 'https://placehold.co/400x300?text=DJI+Ronin+SC', 'GOOD', 'BORROWED');
    insertEquipment.run(2, 'AUD-01', 'Loa kéo di động JBL PartyBox 310', 'https://placehold.co/400x300?text=JBL+PartyBox', 'GOOD', 'AVAILABLE');
    insertEquipment.run(2, 'AUD-02', 'Bộ 2 Micro không dây Shure BLX288', 'https://placehold.co/400x300?text=Micro+Shure', 'GOOD', 'BORROWED');
    insertEquipment.run(3, 'LGT-01', 'Đèn LED Studio Godox SL60W', 'https://placehold.co/400x300?text=Godox+SL60W', 'MINOR_DAMAGE', 'AVAILABLE');
    insertEquipment.run(3, 'LGT-02', 'Bộ Softbox bát giác 80cm', 'https://placehold.co/400x300?text=Softbox+80cm', 'GOOD', 'AVAILABLE');
    insertEquipment.run(4, 'EVT-01', 'Bộ 4 máy bộ đàm Motorola GP-328', 'https://placehold.co/400x300?text=Walkie+Talkie', 'BROKEN', 'MAINTENANCE');
    insertEquipment.run(4, 'EVT-02', 'Khung Standee chữ X cỡ lớn', 'https://placehold.co/400x300?text=Standee+X', 'GOOD', 'AVAILABLE');

    const insertRequest = db.prepare(
      `INSERT INTO borrow_requests (user_id, approved_by, purpose, borrow_date, expected_return_date, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const insertDetail = db.prepare(
      `INSERT INTO borrow_details (request_id, equipment_id, condition_before)
       VALUES (?, ?, ?)`
    );

    // Phiếu 1: Đang mượn (Main Flow 2 - Check-in & Báo hỏng)
    const req1 = insertRequest.run(3, 2, 'Quay video giới thiệu CLB kỳ Fall', offsetIso(-2), offsetIso(1), 'BORROWED');
    insertDetail.run(Number(req1.lastInsertRowid), 2, 'Nguyên vẹn, kèm hộp đựng và cáp sạc');
    insertDetail.run(Number(req1.lastInsertRowid), 4, 'Nguyên vẹn, đủ 2 tay mic và đầu thu');

    // Phiếu 2: Chờ duyệt (Main Flow 1 & 3 - Duyệt hoặc Từ chối)
    const req2 = insertRequest.run(4, null, 'Tổ chức Workshop chia sẻ kỹ năng thiết kế', offsetIso(1), offsetIso(3), 'PENDING');
    insertDetail.run(Number(req2.lastInsertRowid), 1, 'Nguyên vẹn');
    insertDetail.run(Number(req2.lastInsertRowid), 3, 'Nguyên vẹn');

    // Phiếu 3: Quá hạn (Main Flow 4 - Cảnh báo quá hạn trên Dashboard)
    insertRequest.run(4, 2, 'Chụp ảnh kỷ yếu nhóm', offsetIso(-5), offsetIso(-1), 'OVERDUE');

    // Lịch sử bảo trì mẫu cho bộ đàm EVT-01
    db.prepare(
      `INSERT INTO maintenance_logs (equipment_id, reported_by, issue_description, cost, status)
       VALUES (?, ?, ?, ?, ?)`
    ).run(7, 2, 'Hỏng loa ngoài 1 chiếc bộ đàm, cần thay linh kiện', 250000, 'IN_PROGRESS');
  });
}

export function seedIfEmpty(): void {
  initSchema();
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (row.count === 0) {
    seedData();
  }
}

export function resetAndSeedDemoData(): void {
  initSchema();
  runInTransaction(() => {
    db.exec(`
      DELETE FROM maintenance_logs;
      DELETE FROM borrow_details;
      DELETE FROM borrow_requests;
      DELETE FROM equipments;
      DELETE FROM categories;
      DELETE FROM users;
      DELETE FROM sqlite_sequence;
    `);
  });
  seedData();
}
