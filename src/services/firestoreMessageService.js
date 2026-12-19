/**
 * Backend tin nhắn — Cloud Firestore (Phase 12).
 *
 * Cấu trúc:
 *  - `conversations/{conversationId}` — một cuộc trò chuyện 1–1. Với chat
 *    1–1, id được sinh TẤT ĐỊNH từ 2 uid đã sắp xếp
 *    (`dm_{uidNhỏHơn}_{uidLớnHơn}` — xem `directConversationId`) để không
 *    bao giờ tạo trùng cuộc trò chuyện giữa cùng một cặp người, kể cả khi
 *    cả hai cùng bấm "Nhắn tin mới" gần như đồng thời.
 *  - `conversations/{conversationId}/messages/{messageId}` — tin nhắn,
 *    subcollection con của conversation tương ứng.
 *
 * Không dùng `receiverId` riêng trên message — 1–1 chat chỉ cần
 * `conversation.participantIds` là đủ xác định "người nhận còn lại", vừa
 * đúng tinh thần "không lưu dữ liệu thừa" của Phase 12, vừa dễ mở rộng
 * sang group chat sau này (participantIds có thể > 2 phần tử) mà không
 * phải đổi schema message.
 *
 * Trạng thái "đã đọc" lưu ở CẤP CONVERSATION (`unreadCounts`/`lastReadAt`,
 * cả hai đều là map theo uid) thay vì ghi lên từng message — tránh phải
 * cập nhật hàng loạt document con mỗi lần user mở lại cuộc trò chuyện.
 *
 * Đọc/ghi bị giới hạn nghiêm ngặt ở `firestore.rules`: chỉ participant của
 * MỘT conversation cụ thể mới đọc được conversation/message đó — kể cả
 * admin cũng KHÔNG có ngoại lệ (xem chú thích trong `firestore.rules`).
 */

import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import { getUserDepartmentIds } from './userService'
import { timestampToIso } from './firestoreUtils'

const CONVERSATIONS = 'conversations'
const MESSAGES = 'messages'
const USERS = 'users'
const DEPARTMENTS = 'departments'

function getDbOrThrow() {
  const db = getDb()
  if (!db) throw new Error('Firestore chưa được cấu hình.')
  return db
}

function directConversationId(uidA, uidB) {
  const [first, second] = [uidA, uidB].sort()
  return `dm_${first}_${second}`
}

function conversationFromSnapshot(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    exists: true,
    participantIds: Array.isArray(data.participantIds) ? data.participantIds : [],
    participants: Array.isArray(data.participants) ? data.participants : [],
    unreadCounts: data.unreadCounts ?? {},
    lastReadAt: data.lastReadAt ?? {},
    lastMessage: data.lastMessage ?? null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt ?? data.createdAt),
  }
}

function messageFromSnapshot(snapshot) {
  const data = snapshot.data()
  return {
    id: snapshot.id,
    ...data,
    senderId: data.senderId ?? null,
    text: typeof data.text === 'string' ? data.text : '',
    sendEmail: data.sendEmail === true,
    createdAt: timestampToIso(data.createdAt),
  }
}

/**
 * Realtime danh sách cuộc trò chuyện của `uid` — KHÔNG dùng `orderBy` kèm
 * `array-contains` trong cùng một query Firestore để tránh bắt buộc phải
 * tạo composite index thủ công trên Firebase Console; sắp xếp theo
 * `lastMessageAt` được làm ở client, dữ liệu hội thoại của một người
 * thường chỉ vài chục dòng nên không đáng lo hiệu năng.
 *
 * @returns {() => void} hàm unsubscribe
 */
export function subscribeConversations(uid, callback) {
  const db = getDbOrThrow()
  const conversations = new Map()
  const teamSubscriptions = new Map()
  let profile = null
  let departments = []
  let generalCreationStarted = false

  const emit = () => {
    callback([...conversations.values()].sort((a, b) =>
      (b.lastMessageAt ?? '').localeCompare(a.lastMessageAt ?? ''),
    ))
  }
  const setConversation = (id, conversation) => {
    if (conversation) conversations.set(id, conversation)
    else conversations.delete(id)
    emit()
  }

  const syncTeamSubscriptions = () => {
    const departmentIds = new Set(getUserDepartmentIds(profile))
    const relevantDepartments = departments.filter((department) =>
      profile?.role === 'admin' ||
      department.managerId === uid ||
      departmentIds.has(department.id),
    )
    const relevantIds = new Set(relevantDepartments.map((department) => department.id))

    teamSubscriptions.forEach((unsubscribe, departmentId) => {
      if (relevantIds.has(departmentId)) return
      unsubscribe()
      teamSubscriptions.delete(departmentId)
      setConversation(teamConversationId(departmentId), null)
    })

    relevantDepartments.forEach((department) => {
      const canManageMembership = profile?.role === 'admin' || department.managerId === uid
      const isMember = departmentIds.has(department.id)
      const conversationId = teamConversationId(department.id)
      const currentConversation = conversations.get(conversationId)

      if (currentConversation?.exists) {
        conversations.set(conversationId, {
          ...currentConversation,
          name: department.name,
          description: department.description ?? '',
          managerId: department.managerId ?? null,
          managerName: department.managerName ?? null,
          canReadMessages: isMember,
          canManageMembership,
        })
      } else if (currentConversation) {
        setConversation(
          conversationId,
          canManageMembership
            ? {
                ...currentConversation,
                name: department.name,
                description: department.description ?? '',
                managerId: department.managerId ?? null,
                managerName: department.managerName ?? null,
                canManageMembership,
              }
            : null,
        )
      }

      if (!teamSubscriptions.has(department.id)) {
        const unsubscribe = onSnapshot(
          doc(db, CONVERSATIONS, conversationId),
          (snapshot) => {
            const currentDepartment =
              departments.find((item) => item.id === department.id) ?? department
            const currentDepartmentIds = new Set(getUserDepartmentIds(profile))
            const currentCanManage =
              profile?.role === 'admin' || currentDepartment.managerId === uid

            if (!snapshot.exists()) {
              setConversation(
                conversationId,
                currentCanManage
                  ? {
                      id: conversationId,
                      type: 'group',
                      conversationType: 'team',
                      departmentId: department.id,
                      name: currentDepartment.name,
                      description: currentDepartment.description ?? '',
                      participantIds: [],
                      participants: [],
                      managerId: currentDepartment.managerId ?? null,
                      managerName: currentDepartment.managerName ?? null,
                      canReadMessages: currentDepartmentIds.has(department.id),
                      canManageMembership: currentCanManage,
                      exists: false,
                    }
                  : null,
              )
              return
            }

            const conversation = conversationFromSnapshot(snapshot)
            if (
              conversation.conversationType !== 'team' ||
              conversation.departmentId !== department.id
            ) {
              console.error(
                `[firestoreMessageService] Conversation ${conversationId} không khớp bộ phận.`,
              )
              setConversation(conversationId, null)
              return
            }

            setConversation(conversationId, {
              ...conversation,
              name: currentDepartment.name,
              description: currentDepartment.description ?? '',
              managerId: currentDepartment.managerId ?? null,
              managerName: currentDepartment.managerName ?? null,
              canReadMessages: currentDepartmentIds.has(department.id),
              canManageMembership: currentCanManage,
            })
          },
          (error) => {
            console.error(
              `[firestoreMessageService] Không thể theo dõi team ${department.id}:`,
              error,
            )
            setConversation(conversationId, null)
          },
        )
        teamSubscriptions.set(department.id, unsubscribe)
      }
    })
    emit()
  }

  const unsubscribeConversations = onSnapshot(
    query(collection(db, CONVERSATIONS), where('participantIds', 'array-contains', uid)),
    (snapshot) => {
      const existingIds = new Set(snapshot.docs.map((item) => item.id))
      conversations.forEach((conversation, id) => {
        if (conversation.conversationType !== 'team' && id !== 'general' && !existingIds.has(id)) {
          conversations.delete(id)
        }
      })
      snapshot.docs.forEach((item) => conversations.set(item.id, conversationFromSnapshot(item)))
      emit()
    },
    (error) => console.error('[firestoreMessageService] subscribeConversations lỗi:', error),
  )

  const unsubscribeGeneral = onSnapshot(
    doc(db, CONVERSATIONS, 'general'),
    (snapshot) => {
      if (snapshot.exists()) {
        conversations.set(snapshot.id, conversationFromSnapshot(snapshot))
        emit()
      } else {
        conversations.delete('general')
        emit()
        if (!generalCreationStarted) {
          generalCreationStarted = true
          getOrCreateGeneralConversation(uid).catch((error) =>
            {
              generalCreationStarted = false
              console.error('[firestoreMessageService] Không thể khởi tạo tin nhắn chung:', error)
            },
          )
        }
      }
    },
    (error) => console.error('[firestoreMessageService] Không thể theo dõi tin nhắn chung:', error),
  )

  const unsubscribeProfile = onSnapshot(
    doc(db, USERS, uid),
    (snapshot) => {
      profile = snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null
      syncTeamSubscriptions()
    },
    (error) => console.error('[firestoreMessageService] Không thể theo dõi hồ sơ hiện tại:', error),
  )

  const unsubscribeDepartments = onSnapshot(
    collection(db, DEPARTMENTS),
    (snapshot) => {
      departments = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }))
      syncTeamSubscriptions()
    },
    (error) => console.error('[firestoreMessageService] Không thể theo dõi danh sách bộ phận:', error),
  )

  return () => {
    unsubscribeConversations()
    unsubscribeGeneral()
    unsubscribeProfile()
    unsubscribeDepartments()
    teamSubscriptions.forEach((unsubscribe) => unsubscribe())
    teamSubscriptions.clear()
  }
}

function teamConversationId(departmentId) {
  return `team_${departmentId}`
}

/** Đảm bảo tồn tại một hội thoại chung duy nhất cho toàn hệ thống. */
export async function getOrCreateGeneralConversation(uid) {
  const db = getDbOrThrow()
  const ref = doc(db, CONVERSATIONS, 'general')

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref)
    if (snapshot.exists()) {
      const existing = conversationFromSnapshot(snapshot)
      if (existing.conversationType !== 'general') {
        throw new Error('ID hội thoại chung đã được sử dụng cho loại hội thoại khác.')
      }
      return existing
    }

    const now = new Date().toISOString()
    const conversation = {
      type: 'group',
      conversationType: 'general',
      name: 'Tin nhắn chung',
      participantIds: [],
      participants: [],
      createdBy: uid,
      lastMessage: null,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    }
    transaction.set(ref, conversation)
    return { id: ref.id, ...conversation, exists: true }
  })
}

/** Tạo hoặc liên kết hội thoại team với đúng một bộ phận. */
export async function createTeamConversation(teamConversation, creatorId) {
  const departmentId = teamConversation?.departmentId ?? teamConversation?.id
  if (!departmentId || !creatorId) {
    throw new Error('Thiếu bộ phận hoặc người tạo hội thoại team.')
  }

  const db = getDbOrThrow()
  const ref = doc(db, CONVERSATIONS, teamConversationId(departmentId))
  const departmentRef = doc(db, DEPARTMENTS, departmentId)

  return runTransaction(db, async (transaction) => {
    const [snapshot, departmentSnapshot] = await Promise.all([
      transaction.get(ref),
      transaction.get(departmentRef),
    ])
    if (!departmentSnapshot.exists()) {
      throw new Error('Không tìm thấy bộ phận được yêu cầu.')
    }

    const currentDepartment = departmentSnapshot.data()
    if (typeof currentDepartment.name !== 'string') {
      throw new Error('Bộ phận không có tên hợp lệ.')
    }

    if (snapshot.exists()) {
      const existing = conversationFromSnapshot(snapshot)
      if (existing.conversationType !== 'team' || existing.departmentId !== departmentId) {
        throw new Error('ID hội thoại team đã được sử dụng cho bộ phận khác.')
      }
      return existing
    }

    const now = new Date().toISOString()
    const conversation = {
      type: 'group',
      conversationType: 'team',
      departmentId: departmentSnapshot.id,
      name: currentDepartment.name,
      participantIds: [],
      participants: [],
      createdBy: creatorId,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    }
    transaction.set(ref, conversation)
    return { id: ref.id, ...conversation, exists: true }
  })
}

/** Realtime tin nhắn của một cuộc trò chuyện, cũ → mới. */
export function subscribeMessages(conversationId, callback) {
  const db = getDbOrThrow()
  const q = query(
    collection(db, CONVERSATIONS, conversationId, MESSAGES),
    orderBy('createdAt', 'asc'),
  )

  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map(messageFromSnapshot)),
    (error) => {
      console.error('[firestoreMessageService] subscribeMessages lỗi:', error)
      callback([])
    },
  )
}

/**
 * Mở cuộc trò chuyện 1–1 giữa `me` và `other` — tạo mới nếu chưa có, trả
 * về cuộc trò chuyện cũ nếu đã tồn tại (KHÔNG tạo trùng). `me`/`other` là
 * person ref dạng `userService.toPersonRef()` (`{id, name, email,
 * photoURL, initials}`).
 */
export async function getOrCreateDirectConversation(me, other) {
  const db = getDbOrThrow()
  const id = directConversationId(me.id, other.id)
  const ref = doc(db, CONVERSATIONS, id)

  const existing = await getDoc(ref)
  if (existing.exists()) return conversationFromSnapshot(existing)

  const now = new Date().toISOString()
  const [firstId, secondId] = [me.id, other.id].sort()
  const participants = firstId === me.id ? [me, other] : [other, me]

  const conversation = {
    type: 'direct',
    participantIds: [firstId, secondId],
    participants,
    lastMessage: null,
    lastMessageAt: now,
    unreadCounts: { [me.id]: 0, [other.id]: 0 },
    lastReadAt: { [me.id]: now },
    createdAt: now,
    updatedAt: now,
  }

  await setDoc(ref, conversation)
  return { id, ...conversation }
}

/**
 * Gửi tin nhắn — ghi ĐỒNG THỜI (batch) tin nhắn mới VÀ cập nhật
 * `lastMessage`/`lastMessageAt`/`unreadCounts` trên conversation cha, để
 * danh sách cuộc trò chuyện không bao giờ "lệch" khỏi tin nhắn thật.
 */
export async function sendMessage({
  conversationId,
  participantIds = [],
  senderId,
  text,
  sendEmail = false,
}) {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('Nội dung tin nhắn không được để trống.')

  const db = getDbOrThrow()
  const now = new Date().toISOString()

  const messageRef = doc(collection(db, CONVERSATIONS, conversationId, MESSAGES))
  const conversationRef = doc(db, CONVERSATIONS, conversationId)
  const conversationSnapshot = await getDoc(conversationRef)
  if (!conversationSnapshot.exists()) throw new Error('Không tìm thấy cuộc trò chuyện.')
  const conversationType = conversationSnapshot.data().conversationType

  const batch = writeBatch(db)
  batch.set(messageRef, {
    conversationId,
    senderId,
    text: trimmed,
    sendEmail: sendEmail === true,
    createdAt: now,
  })

  if (['general', 'team'].includes(conversationType)) {
    await batch.commit()
    return {
      id: messageRef.id,
      conversationId,
      senderId,
      text: trimmed,
      sendEmail: sendEmail === true,
      createdAt: now,
    }
  }

  // Direct chat (Phase 12): `participantIds` luôn có đúng 1 người khác
  // ngoài senderId, nên vòng lặp dưới đây tương đương hệt hành vi cũ
  // (`unreadCounts.${otherId}`). Group chat (Phase 12.x): tăng unread cho
  // MỌI participant khác — không riêng một người.
  const conversationUpdate = {
    lastMessage: { text: trimmed, senderId, createdAt: now },
    lastMessageAt: now,
    updatedAt: now,
  }
  participantIds
    .filter((uid) => uid !== senderId)
    .forEach((uid) => {
      conversationUpdate[`unreadCounts.${uid}`] = increment(1)
    })
  batch.update(conversationRef, conversationUpdate)

  await batch.commit()
  return {
    id: messageRef.id,
    conversationId,
    senderId,
    text: trimmed,
    sendEmail: sendEmail === true,
    createdAt: now,
  }
}

/** Đánh dấu đã đọc — CHỈ reset unread/lastReadAt của CHÍNH `uid`. */
export async function markConversationRead(conversationId, uid) {
  const db = getDbOrThrow()
  const now = new Date().toISOString()

  const conversationRef = doc(db, CONVERSATIONS, conversationId)
  const snapshot = await getDoc(conversationRef)
  if (!snapshot.exists() || ['general', 'team'].includes(snapshot.data().conversationType)) return

  await updateDoc(conversationRef, {
    [`unreadCounts.${uid}`]: 0,
    [`lastReadAt.${uid}`]: now,
    updatedAt: now,
  })
}

/**
 * ------------------------------------------------------------------
 * CHAT NHÓM (Phase 12.x) — do Admin quản lý.
 *
 * Không dùng deterministic ID kiểu `dm_...` của chat 1–1 (một group
 * KHÔNG có "cặp uid" cố định). ID sinh bằng chính cơ chế auto-ID của
 * Firestore (`doc(collection(db, CONVERSATIONS)).id`), gắn tiền tố
 * `group_` để phân biệt trực quan với `dm_...` khi debug — KHÔNG bao giờ
 * dùng tên nhóm làm document ID (tên có thể đổi, có thể trùng).
 *
 * `participants` tiếp tục dùng đúng shape person ref của
 * `userService.toPersonRef()` (`{id, name, email, photoURL, initials}`)
 * — cùng convention với chat 1–1, không tạo shape dữ liệu mới.
 * ------------------------------------------------------------------
 */

function dedupeParticipants(peopleLists) {
  const map = new Map()
  peopleLists.flat().forEach((person) => {
    if (person?.id) map.set(person.id, person)
  })
  return Array.from(map.values())
}

/**
 * Tạo cuộc trò chuyện nhóm — CHỈ admin gọi được (enforced ở
 * `firestore.rules`). `creator` luôn được tự động thêm vào nhóm (kể cả
 * nếu không có mặt trong `members`) vì rule bắt buộc `createdBy` phải là
 * một participant.
 *
 * `description`/`photoURL` LUÔN được ghi (dù rỗng/null) — KHÔNG bao giờ
 * bỏ field khi không nhập, để `firestore.rules` không phải xử lý "field
 * có thể vắng mặt" (đơn giản + khớp field-lock `hasOnly()` ở update).
 * `photoURL` chỉ nhận URL người dùng tự dán vào — dự án KHÔNG dùng
 * Firebase Storage nên không có bước upload ảnh.
 */
export async function createGroupConversation({ creator, name, description, photoURL, members }) {
  if (!creator?.id) throw new Error('Thiếu thông tin người tạo nhóm.')

  const trimmedName = name?.trim()
  if (!trimmedName) throw new Error('Tên nhóm không được để trống.')

  const participants = dedupeParticipants([[creator], members ?? []])
  const participantIds = participants.map((person) => person.id)

  if (participantIds.length < 2) {
    throw new Error('Nhóm cần ít nhất 2 thành viên (kể cả bạn).')
  }

  const db = getDbOrThrow()
  const id = `group_${doc(collection(db, CONVERSATIONS)).id}`
  const ref = doc(db, CONVERSATIONS, id)
  const now = new Date().toISOString()

  const conversation = {
    type: 'group',
    name: trimmedName,
    description: description?.trim() ?? '',
    photoURL: photoURL?.trim() || null,
    participantIds,
    participants,
    createdBy: creator.id,
    lastMessage: null,
    lastMessageAt: now,
    unreadCounts: Object.fromEntries(participantIds.map((uid) => [uid, 0])),
    lastReadAt: { [creator.id]: now },
    createdAt: now,
    updatedAt: now,
  }

  await setDoc(ref, conversation)
  return { id, ...conversation }
}

/**
 * Cập nhật thông tin nhóm (tên/mô tả/ảnh) — CHỈ admin/đang là participant
 * (enforced ở rules). Nhận patch một phần (`{name}`, `{description}`,
 * `{photoURL}`, hoặc kết hợp) — field nào KHÔNG có trong `patch` thì
 * KHÔNG bị đụng tới trên Firestore (dùng `updateDoc` từng phần, không
 * ghi đè cả field kia về rỗng).
 */
export async function updateGroupConversation(conversationId, { name, description, photoURL } = {}) {
  const payload = { updatedAt: new Date().toISOString() }

  if (name !== undefined) {
    const trimmedName = name.trim()
    if (!trimmedName) throw new Error('Tên nhóm không được để trống.')
    payload.name = trimmedName
  }
  if (description !== undefined) {
    payload.description = description?.trim() ?? ''
  }
  if (photoURL !== undefined) {
    payload.photoURL = photoURL?.trim() || null
  }

  const db = getDbOrThrow()
  await updateDoc(doc(db, CONVERSATIONS, conversationId), payload)
}

/**
 * Thêm thành viên vào nhóm — nhận `conversation` hiện tại (từ state đã
 * subscribe) để tính lại TOÀN BỘ `participantIds`/`participants` ở
 * client rồi ghi đè, thay vì dùng `arrayUnion` — vì rules Phase 12.x
 * validate `participants.size() == participantIds.size()`, ghi đè trọn
 * vẹn cả hai mảng đảm bảo chúng luôn khớp nhau tuyệt đối.
 */
export async function addGroupParticipants(conversation, newMembers) {
  const participants = dedupeParticipants([conversation.participants ?? [], newMembers ?? []])
  const participantIds = participants.map((person) => person.id)

  const db = getDbOrThrow()
  await updateDoc(doc(db, CONVERSATIONS, conversation.id), {
    participantIds,
    participants,
    updatedAt: new Date().toISOString(),
  })
}

/**
 * Xóa MỘT thành viên khỏi nhóm — không cho xóa `createdBy` (người tạo
 * nhóm), và luôn phải còn lại tối thiểu 2 thành viên sau khi xóa (khớp
 * điều kiện `participantIds.size() >= 2` ở rules).
 */
export async function removeGroupParticipant(conversation, uid) {
  if (uid === conversation.createdBy) {
    throw new Error('Không thể xóa người tạo nhóm.')
  }

  const participants = (conversation.participants ?? []).filter((person) => person.id !== uid)
  const participantIds = participants.map((person) => person.id)

  if (participantIds.length < 2) {
    throw new Error('Nhóm cần giữ lại ít nhất 2 thành viên.')
  }

  const db = getDbOrThrow()
  await updateDoc(doc(db, CONVERSATIONS, conversation.id), {
    participantIds,
    participants,
    updatedAt: new Date().toISOString(),
  })
}
