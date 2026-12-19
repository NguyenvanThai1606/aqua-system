import { loadCollection, saveCollection } from '../utils/collectionStorage'

const STORAGE_KEY = 'aqua:payrollEntries'
let store = loadCollection(STORAGE_KEY, [])

function persist() {
  saveCollection(STORAGE_KEY, store)
}

function normalize(input, id, actorId, current = {}) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month || '')) {
    throw new Error('Tháng bảng lương không hợp lệ.')
  }
  if (!input.userId?.trim()) throw new Error('Nhân sự là bắt buộc.')
  const baseSalary = Number(input.baseSalary)
  const bonus = Number(input.bonus)
  if (!Number.isFinite(baseSalary) || baseSalary < 0) throw new Error('Lương cứng phải là số không âm.')
  if (!Number.isFinite(bonus) || bonus < 0) throw new Error('Thưởng phải là số không âm.')

  const now = new Date().toISOString()
  return {
    id,
    month: input.month,
    userId: input.userId,
    userName: String(input.userName ?? '').trim(),
    position: String(input.position ?? '').trim(),
    workContent: String(input.workContent ?? '').trim(),
    baseSalary: Math.round(baseSalary),
    bonus: Math.round(bonus),
    note: String(input.note ?? '').trim(),
    createdBy: current.createdBy ?? actorId,
    updatedBy: actorId,
    createdAt: current.createdAt ?? now,
    updatedAt: now,
  }
}

export async function listPayrollEntries(month) {
  return store
    .filter((entry) => entry.month === month)
    .map((entry) => structuredClone(entry))
}

export async function savePayrollEntry(input, currentUser) {
  if (!currentUser?.uid) throw new Error('Chưa xác định người dùng đang đăng nhập.')
  const id = `${input.month}_${input.userId}`
  const current = store.find((entry) => entry.id === id) || {}
  const entry = normalize(input, id, currentUser.uid, current)
  store = [...store.filter((item) => item.id !== id), entry]
  persist()
  return structuredClone(entry)
}
