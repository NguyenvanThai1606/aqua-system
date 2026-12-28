import { doc, getDoc, setDoc } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import { timestampToIso, withTimeout, wrapFirestoreError } from './firestoreUtils'

const USERS = 'users'
const AQUARIUM = 'aquarium'
const STATE_DOCUMENT = 'state'
const FIRESTORE_TIMEOUT_MS = 8000

function getDbOrThrow() {
  const db = getDb()
  if (!db) throw new Error('Firestore chưa được cấu hình.')
  return db
}

function stateDocument(uid) {
  if (!uid) throw new Error('Chưa xác định người dùng đang đăng nhập.')
  return doc(getDbOrThrow(), USERS, uid, AQUARIUM, STATE_DOCUMENT)
}

function fromFirestore(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null

  const speciesId = typeof data.speciesId === 'string' && data.speciesId
    ? data.speciesId
    : null
  const xp = Number(data.xp)
  const food = Number(data.foodCount)

  return {
    schemaVersion: 2,
    fish: speciesId ? {
      speciesId,
      name: typeof data.name === 'string' ? data.name : '',
      xp: Number.isFinite(xp) && xp >= 0 ? Math.floor(xp) : 0,
    } : null,
    food: Number.isFinite(food) && food >= 0 ? Math.floor(food) : 0,
    lastClaimDate: typeof data.lastClaimDate === 'string' ? data.lastClaimDate : '',
    streak: Number.isInteger(data.streak) && data.streak > 0 ? data.streak : 0,
    rollsRemaining: Number.isInteger(data.rollsRemaining) && data.rollsRemaining >= 0 && data.rollsRemaining <= 6
      ? data.rollsRemaining
      : 6,
    maxRolls: 6,
    pointerFollow: typeof data.pointerFollow === 'boolean' ? data.pointerFollow : true,
    adoptedAt: typeof data.adoptedAt === 'string' ? data.adoptedAt : '',
    candidateSpeciesId: typeof data.candidateSpeciesId === 'string'
      ? data.candidateSpeciesId
      : null,
    updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : '',
  }
}

function toFirestore(state) {
  return {
    speciesId: state.fish?.speciesId ?? null,
    name: state.fish?.name ?? null,
    xp: state.fish?.xp ?? 0,
    foodCount: state.food,
    lastClaimDate: state.lastClaimDate,
    streak: state.streak,
    rollsRemaining: state.rollsRemaining,
    pointerFollow: state.pointerFollow,
    adoptedAt: state.adoptedAt,
    candidateSpeciesId: state.candidateSpeciesId ?? null,
    updatedAt: state.updatedAt || new Date().toISOString(),
  }
}

export async function loadAquariumState(uid) {
  const ref = stateDocument(uid)

  try {
    const snapshot = await withTimeout(
      getDoc(ref),
      FIRESTORE_TIMEOUT_MS,
      'Đọc hồ cá từ Firestore',
    )
    return snapshot.exists() ? fromFirestore(snapshot.data()) : null
  } catch (error) {
    throw wrapFirestoreError(error, 'loadAquariumState')
  }
}

export async function saveAquariumState(uid, state) {
  const ref = stateDocument(uid)
  const payload = toFirestore(state)

  try {
    await withTimeout(
      setDoc(ref, payload),
      FIRESTORE_TIMEOUT_MS,
      'Lưu hồ cá lên Firestore',
    )
    return { ...state, updatedAt: payload.updatedAt }
  } catch (error) {
    throw wrapFirestoreError(error, 'saveAquariumState')
  }
}
