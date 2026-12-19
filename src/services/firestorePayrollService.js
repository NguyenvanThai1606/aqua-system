import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import { timestampToIso, toFirestorePayload, wrapFirestoreError } from './firestoreUtils'

const COLLECTION = 'payrollEntries'

function getDbOrThrow() {
  const db = getDb()
  if (!db) throw new Error('Firestore chưa được cấu hình.')
  return db
}

function entryId(month, userId) {
  return `${month}_${userId}`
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

function fromSnapshot(snapshot) {
  const data = snapshot.data()
  return {
    ...data,
    id: snapshot.id,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt ?? data.createdAt),
  }
}

export async function listPayrollEntries(month) {
  const db = getDbOrThrow()
  try {
    const snapshot = await getDocs(query(collection(db, COLLECTION), where('month', '==', month)))
    return snapshot.docs.map(fromSnapshot)
  } catch (error) {
    throw wrapFirestoreError(error, 'listPayrollEntries')
  }
}

export async function savePayrollEntry(input, currentUser) {
  const db = getDbOrThrow()
  if (!currentUser?.uid) throw new Error('Chưa xác định người dùng đang đăng nhập.')

  const id = entryId(input.month, input.userId)
  const ref = doc(db, COLLECTION, id)
  try {
    const snapshot = await getDoc(ref)
    const current = snapshot.exists() ? fromSnapshot(snapshot) : {}
    const entry = normalize(input, id, currentUser.uid, current)
    await setDoc(ref, toFirestorePayload(entry))
    return structuredClone(entry)
  } catch (error) {
    throw wrapFirestoreError(error, 'savePayrollEntry')
  }
}
