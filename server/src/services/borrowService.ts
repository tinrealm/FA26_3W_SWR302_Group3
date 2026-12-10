import { db, syncOverdueRequests } from '../db/database';

export interface EquipmentConflict {
  equipment_id: number;
  asset_code: string;
  equipment_name: string;
  reason: string;
}

export interface ConflictCheckResult {
  ok: boolean;
  conflicts: EquipmentConflict[];
}

interface EquipmentRow {
  id: number;
  asset_code: string;
  name: string;
  condition_status: string;
  availability_status: string;
}

interface OverlapRow {
  request_id: number;
  status: string;
  borrow_date: string;
  expected_return_date: string;
  borrower_name: string;
}

function formatDateVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function checkEquipmentConflicts(
  equipmentIds: number[],
  borrowDateIso: string,
  expectedReturnDateIso: string,
  excludeRequestId?: number
): ConflictCheckResult {
  syncOverdueRequests();

  const conflicts: EquipmentConflict[] = [];
  const getEquipmentStmt = db.prepare(
    `SELECT id, asset_code, name, condition_status, availability_status
     FROM equipments
     WHERE id = ?`
  );

  const overlapSql = `
    SELECT br.id AS request_id, br.status, br.borrow_date, br.expected_return_date, u.full_name AS borrower_name
    FROM borrow_details bd
    JOIN borrow_requests br ON br.id = bd.request_id
    JOIN users u ON u.id = br.user_id
    WHERE bd.equipment_id = ?
      AND br.status IN ('APPROVED', 'BORROWED', 'OVERDUE')
      AND datetime(br.borrow_date) < datetime(?)
      AND datetime(br.expected_return_date) > datetime(?)
      ${excludeRequestId ? 'AND br.id != ?' : ''}
    ORDER BY datetime(br.borrow_date) ASC
  `;
  const overlapStmt = db.prepare(overlapSql);

  for (const eqId of equipmentIds) {
    const eq = getEquipmentStmt.get(eqId) as EquipmentRow | undefined;
    if (!eq) {
      conflicts.push({
        equipment_id: eqId,
        asset_code: `#${eqId}`,
        equipment_name: 'Thiết bị không tồn tại',
        reason: 'Không tìm thấy thiết bị trong hệ thống.',
      });
      continue;
    }

    if (eq.availability_status === 'MAINTENANCE' || eq.condition_status === 'BROKEN') {
      conflicts.push({
        equipment_id: eq.id,
        asset_code: eq.asset_code,
        equipment_name: eq.name,
        reason: 'Thiết bị đang hỏng hoặc đang bảo trì, tạm ngưng cho mượn.',
      });
      continue;
    }

    const overlaps = (excludeRequestId
      ? overlapStmt.all(eqId, expectedReturnDateIso, borrowDateIso, excludeRequestId)
      : overlapStmt.all(eqId, expectedReturnDateIso, borrowDateIso)) as unknown as OverlapRow[];

    if (overlaps.length > 0) {
      const first = overlaps[0];
      const statusLabel =
        first.status === 'APPROVED'
          ? 'đã được duyệt'
          : first.status === 'OVERDUE'
          ? 'đang quá hạn trả'
          : 'đang được mượn';
      conflicts.push({
        equipment_id: eq.id,
        asset_code: eq.asset_code,
        equipment_name: eq.name,
        reason: `Trùng lịch với phiếu #${first.request_id} (${statusLabel}, từ ${formatDateVi(
          first.borrow_date
        )} đến ${formatDateVi(first.expected_return_date)}).`,
      });
    }
  }

  return {
    ok: conflicts.length === 0,
    conflicts,
  };
}

export interface RequestDetailItem {
  id: number;
  request_id: number;
  equipment_id: number;
  asset_code: string;
  equipment_name: string;
  category_name: string;
  condition_status: string;
  availability_status: string;
  condition_before: string | null;
  condition_after: string | null;
  note: string | null;
}

export function attachDetailsToRequests<T extends { id: number }>(
  requests: T[]
): Array<T & { details: RequestDetailItem[] }> {
  if (requests.length === 0) return [];

  const placeholders = requests.map(() => '?').join(', ');
  const ids = requests.map((r) => r.id);

  const detailRows = db
    .prepare(
      `SELECT
         bd.id,
         bd.request_id,
         bd.equipment_id,
         e.asset_code,
         e.name AS equipment_name,
         c.name AS category_name,
         e.condition_status,
         e.availability_status,
         bd.condition_before,
         bd.condition_after,
         bd.note
       FROM borrow_details bd
       JOIN equipments e ON e.id = bd.equipment_id
       JOIN categories c ON c.id = e.category_id
       WHERE bd.request_id IN (${placeholders})
       ORDER BY bd.id ASC`
    )
    .all(...ids) as unknown as RequestDetailItem[];

  const map = new Map<number, RequestDetailItem[]>();
  for (const row of detailRows) {
    const list = map.get(row.request_id) || [];
    list.push(row);
    map.set(row.request_id, list);
  }

  return requests.map((req) => ({
    ...req,
    details: map.get(req.id) || [],
  }));
}
