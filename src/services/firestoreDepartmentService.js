/**
 * Backend phòng ban — Cloud Firestore (`departments` collection), Phase 10.
 *
 * Cùng phong cách với `firestoreProjectService.js`: mọi lỗi bọc qua
 * `wrapFirestoreError`, id sinh phía client (`dept-xxxxxxxx`), payload lọc
 * qua `toFirestorePayload` trước khi ghi.
 *
 * Đọc mở cho mọi user đã đăng nhập (phục vụ tab "Cơ cấu tổ chức" cho tất cả),
 * ghi (tạo/sửa/xóa) chỉ admin — enforced ở `firestore.rules`, không chỉ ở
 * đây. Xem thêm `services/userService.js` — nhân viên liên kết với phòng
 * ban bằng `departmentIds` (các uid thật của document phòng ban), với
 * `departmentId`/`departmentName` được giữ làm mirror tương thích ngược.
 */

import { collection, deleteDoc, doc, getDocs, runTransaction } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import { timestampToIso, toFirestorePayload, wrapFirestoreError } from './firestoreUtils'
import { getDepartmentMembershipPatch, getUserDepartmentIds } from './userService'

const COLLECTION = 'departments'
const USERS_COLLECTION = 'users'

function newId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `dept-${crypto.randomUUID().slice(0, 8)}`
  }
  return `dept-${Math.random().toString(36).slice(2, 10)}`
}

function normalize(input) {
  return {
    name: input.name?.trim() ?? '',
    description: input.description?.trim() ?? '',
    managerId: input.managerId || null,
    managerName: input.managerName?.trim() || null,
  }
}

function fromFirestore(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt ?? data.createdAt),
  }
}

function getDbOrThrow() {
  const db = getDb()
  if (!db) throw new Error('Firestore chưa được cấu hình.')
  return db
}

async function ensureLeaderMembership(transaction, db, department) {
  if (!department.managerId) return

  const userRef = doc(db, USERS_COLLECTION, department.managerId)
  const userSnapshot = await transaction.get(userRef)
  if (!userSnapshot.exists()) {
    throw new Error(`Không tìm thấy hồ sơ Leader ${department.managerId}.`)
  }

  const profile = { id: userSnapshot.id, ...userSnapshot.data() }
  const departmentIds = getUserDepartmentIds(profile)
  if (departmentIds.includes(department.id)) return
  if (departmentIds.length >= 100) {
    throw new Error('Không thể thêm Leader: nhân sự đã thuộc tối đa 100 bộ phận.')
  }

  transaction.update(userRef, {
    ...getDepartmentMembershipPatch(
      [...departmentIds, department.id],
      [department],
      profile.departmentName ?? null,
    ),
    updatedAt: department.updatedAt,
  })
}

/** Danh sách toàn bộ phòng ban — mọi user đã đăng nhập đọc được (Phase 10). */
export async function listDepartments() {
  const db = getDbOrThrow()

  try {
    const snapshot = await getDocs(collection(db, COLLECTION))
    return snapshot.docs
      .map(fromFirestore)
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  } catch (error) {
    throw wrapFirestoreError(error, 'listDepartments')
  }
}

/** [Chỉ admin — enforced bởi Firestore Rules] Tạo phòng ban mới. */
export async function createDepartment(data) {
  const db = getDbOrThrow()

  const now = new Date().toISOString()
  const department = {
    id: newId(),
    ...normalize(data),
    createdAt: now,
    updatedAt: now,
  }

  try {
    await runTransaction(db, async (transaction) => {
      await ensureLeaderMembership(transaction, db, department)
      transaction.set(doc(db, COLLECTION, department.id), toFirestorePayload(department))
    })
    return structuredClone(department)
  } catch (error) {
    if (
      error.message?.startsWith('Không tìm thấy hồ sơ Leader') ||
      error.message?.startsWith('Không thể thêm Leader:')
    ) {
      throw error
    }
    throw wrapFirestoreError(error, 'createDepartment')
  }
}

/** [Chỉ admin — enforced bởi Firestore Rules] Sửa phòng ban. */
export async function updateDepartment(id, data) {
  const db = getDbOrThrow()
  const ref = doc(db, COLLECTION, id)

  try {
    const updated = await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(ref)
      if (!snapshot.exists()) throw new Error(`Không tìm thấy phòng ban ${id}`)

      const current = fromFirestore(snapshot)
      const next = {
        ...current,
        ...normalize({ ...current, ...data }),
        updatedAt: new Date().toISOString(),
      }

      await ensureLeaderMembership(transaction, db, next)
      transaction.update(ref, toFirestorePayload(next))
      return next
    })
    return structuredClone(updated)
  } catch (error) {
    if (
      error.message?.startsWith('Không tìm thấy phòng ban') ||
      error.message?.startsWith('Không tìm thấy hồ sơ Leader') ||
      error.message?.startsWith('Không thể thêm Leader:')
    ) {
      throw error
    }
    throw wrapFirestoreError(error, 'updateDepartment')
  }
}

/**
 * [Chỉ admin — enforced bởi Firestore Rules] Xóa phòng ban.
 *
 * KHÔNG tự động gỡ membership khỏi hồ sơ nhân viên — tránh ghi hàng loạt
 * hồ sơ trong một thao tác xóa. Các ID không còn hợp lệ sẽ không được
 * OrgChart tính là membership của phòng ban hiện hữu.
 */
export async function deleteDepartment(id) {
  const db = getDbOrThrow()

  try {
    await deleteDoc(doc(db, COLLECTION, id))
    return id
  } catch (error) {
    throw wrapFirestoreError(error, 'deleteDepartment')
  }
}
