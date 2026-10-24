/**
 * Metadata cho module LỊCH (Phase 11).
 * Cùng phong cách với `data/taskMeta.js` / `data/employeeMeta.js`: UI chỉ
 * đọc nhãn/tone từ đây, không viết cứng chuỗi tiếng Việt rải rác trong JSX.
 */

/**
 * Phạm vi một sự kiện:
 *  - 'personal': lịch cá nhân — chỉ người tạo (owner) được sửa/xóa.
 *  - 'company': lịch chung của công ty — chỉ admin được tạo/sửa/xóa,
 *    nhưng mọi user đã đăng nhập đều xem được (giống cách Project/Task
 *    đang mở quyền đọc cho toàn bộ user — xem `firestore.rules`).
 */
export const EVENT_SCOPES = [
  { id: 'personal', label: 'Cá nhân', tone: 'info' },
  { id: 'company', label: 'Chung công ty', tone: 'primary' },
]

export const DEFAULT_SCOPE = 'personal'

export const EVENT_COLORS = [
  { id: 'aqua', label: 'Xanh ngọc', value: '#0f766e' },
  { id: 'blue', label: 'Xanh dương', value: '#2563eb' },
  { id: 'green', label: 'Xanh lá', value: '#15803d' },
  { id: 'amber', label: 'Hổ phách', value: '#b45309' },
  { id: 'rose', label: 'Hồng đỏ', value: '#be123c' },
  { id: 'slate', label: 'Xám xanh', value: '#475569' },
]

export const DEFAULT_EVENT_COLOR = 'aqua'
const EVENT_COLOR_MAP = new Map(EVENT_COLORS.map((item) => [item.id, item]))

export function getEventColorMeta(id) {
  return EVENT_COLOR_MAP.get(id) ?? null
}

const SCOPE_MAP = new Map(EVENT_SCOPES.map((item) => [item.id, item]))

export function getScopeMeta(id) {
  return SCOPE_MAP.get(id) ?? SCOPE_MAP.get(DEFAULT_SCOPE)
}

/** Các chế độ xem của trang /lich — thứ tự cũng là thứ tự nút chuyển đổi. */
export const CALENDAR_VIEWS = [
  { id: 'month', label: 'Tháng' },
  { id: 'week', label: 'Tuần' },
  { id: 'day', label: 'Ngày' },
  { id: 'year', label: 'Năm' },
  { id: 'agenda', label: 'Lịch biểu' },
]

export const DEFAULT_VIEW = 'month'

/** Tên thứ trong tuần, bắt đầu từ Thứ Hai — dùng cho header lưới tháng/tuần. */
export const WEEKDAY_LABELS_SHORT = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const WEEKDAY_LABELS_FULL = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ Nhật',
]
