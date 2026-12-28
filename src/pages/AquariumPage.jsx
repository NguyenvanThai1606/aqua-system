import { useEffect, useMemo, useRef, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import { loadAquariumState, saveAquariumState } from '../services/aquariumService'
import { useAuth } from '../utils/authContext'
import '../styles/aquarium.css'

const STORAGE_PREFIX = 'aqua:virtualAquarium:'
const DAILY_FOOD = 3
const MAX_ROLLS = 6
const STAGES = [
  { name: 'Cá con', threshold: 0, next: 10, scale: 0.78 },
  { name: 'Cá lớn', threshold: 10, next: 25, scale: 1 },
  { name: 'Trưởng thành', threshold: 25, next: 40, scale: 1.22 },
]
const SPECIES = [
  { id: 'koi', name: 'Cá Koi', rarity: 'Thường', weight: 16, variant: 'koi', palette: { body: '#f07845', accent: '#fff4dc', fin: '#d7513e', marking: '#fff4dc' } },
  { id: 'guppy', name: 'Cá Bảy màu', rarity: 'Thường', weight: 15, variant: 'guppy', palette: { body: '#43a9b7', accent: '#bdf2e9', fin: '#e06d9c', marking: '#ffe18a' } },
  { id: 'clownfish-orange', name: 'Cá hề cam', rarity: 'Thường', weight: 14, variant: 'clownfish-orange', palette: { body: '#f18734', accent: '#fff7e8', fin: '#e16b27', marking: '#fff7e8' } },
  { id: 'angelfish', name: 'Cá Thần tiên', rarity: 'Khá hiếm', weight: 10, variant: 'angelfish', palette: { body: '#e5bd72', accent: '#fff1ca', fin: '#b89555', marking: '#fff5dc' } },
  { id: 'pufferfish', name: 'Cá Nóc', rarity: 'Khá hiếm', weight: 9, variant: 'puffer', palette: { body: '#e5b94f', accent: '#fff0a8', fin: '#d78d3d', marking: '#fff0a8' } },
  { id: 'blue-tang', name: 'Cá đuôi gai xanh', rarity: 'Khá hiếm', weight: 8, variant: 'tang', palette: { body: '#288fc5', accent: '#a8edee', fin: '#194c7e', marking: '#f4cb57' } },
  { id: 'clownfish-red', name: 'Cá hề đỏ', rarity: 'Khá hiếm', weight: 6, variant: 'clownfish-red', palette: { body: '#dc2626', accent: '#fff7ed', fin: '#991b1b', marking: '#fff7ed' } },
  { id: 'betta', name: 'Cá Betta', rarity: 'Hiếm', weight: 5, variant: 'betta', palette: { body: '#7656bf', accent: '#d4b8ff', fin: '#3c83cb', marking: '#e5d7ff' } },
  { id: 'lionfish', name: 'Cá Sư tử', rarity: 'Hiếm', weight: 4, variant: 'lionfish', palette: { body: '#c95d55', accent: '#ffe2b5', fin: '#a53d4d', marking: '#ffe2b5' } },
  { id: 'seahorse', name: 'Cá Ngựa', rarity: 'Hiếm', weight: 4, variant: 'seahorse', palette: { body: '#e68d5a', accent: '#ffd6a4', fin: '#b8564e', marking: '#ffedbc' } },
  { id: 'clownfish-black', name: 'Cá hề đen', rarity: 'Hiếm', weight: 3, variant: 'clownfish-black', palette: { body: '#1f2937', accent: '#f9fafb', fin: '#111827', marking: '#f9fafb' } },
  { id: 'orca', name: 'Cá voi Orca', rarity: 'Huyền thoại', weight: 2, variant: 'whale', palette: { body: '#26394f', accent: '#f8fafc', fin: '#172638', marking: '#f8fafc' } },
  { id: 'shark', name: 'Cá Mập', rarity: 'Huyền thoại', weight: 2, variant: 'shark', palette: { body: '#475569', accent: '#dbeafe', fin: '#334155', marking: '#e2e8f0' } },
  { id: 'arowana', name: 'Cá Rồng', rarity: 'Huyền thoại', weight: 2, variant: 'arowana', palette: { body: '#d97706', accent: '#fde68a', fin: '#92400e', marking: '#fef3c7' } },
]
const TOTAL_ROLL_WEIGHT = SPECIES.reduce((total, species) => total + species.weight, 0)

if (TOTAL_ROLL_WEIGHT !== 100) {
  throw new Error(`Tổng trọng số quay cá phải bằng 100%, hiện là ${TOTAL_ROLL_WEIGHT}%.`)
}

function speciesIdForSave(id) {
  if (id === 'clownfish') return 'clownfish-orange'
  return SPECIES.some((species) => species?.id === id) ? id : 'koi'
}

function rollWeightedSpecies() {
  const roll = Math.random() * TOTAL_ROLL_WEIGHT
  let accumulated = 0
  for (const species of SPECIES) {
    accumulated += species.weight
    if (roll < accumulated) return species
  }
  return SPECIES[SPECIES.length - 1]
}

function localDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dayNumber(dateString) {
  const [year, month, day] = dateString.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function isValidTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function getStage(xp) {
  const value = Math.max(0, Number(xp) || 0)
  let stageIndex = STAGES.length - 1
  for (let index = STAGES.length - 1; index >= 0; index -= 1) {
    if (value >= STAGES[index].threshold) {
      stageIndex = index
      break
    }
  }
  const stage = STAGES[stageIndex]
  const stageXp = value - stage.threshold
  const stageRange = stage.next - stage.threshold
  return {
    ...stage,
    level: stageIndex + 1,
    xpInStage: Math.min(stageXp, stageRange),
    progress: Math.min(100, Math.round((stageXp / stageRange) * 100)),
    maxGrowth: stageIndex === STAGES.length - 1 && value >= stage.next,
  }
}

function normalizeSavedAquarium(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || (value.fish != null && (typeof value.fish !== 'object' || Array.isArray(value.fish)))) {
    throw new Error('Dữ liệu hồ cá không đúng định dạng.')
  }
  const fish = value.fish ?? null
  const speciesId = fish ? speciesIdForSave(fish?.speciesId) : null
  const species = speciesId ? SPECIES.find((item) => item?.id === speciesId) : null
  const xp = Number(fish?.xp)
  const food = Number(value.food)
  if ((fish?.xp !== undefined && (!Number.isFinite(xp) || xp < 0)) || (value.food !== undefined && (!Number.isFinite(food) || food < 0))) {
    throw new Error('Dữ liệu thức ăn hoặc XP không hợp lệ.')
  }
  const lastClaimDate = typeof value.lastClaimDate === 'string' && isValidDate(value.lastClaimDate)
    ? value.lastClaimDate
    : ''
  const adoptedAt = typeof value.adoptedAt === 'string' && isValidDate(value.adoptedAt)
    ? value.adoptedAt
    : localDate()

  return {
    schemaVersion: 2,
    fish: fish ? {
      speciesId: species?.id ?? SPECIES[0].id,
      name: typeof fish.name === 'string' && fish.name.trim() ? fish.name.trim() : species?.name ?? SPECIES[0].name,
      xp: Math.floor(Number.isFinite(xp) ? xp : 0),
    } : null,
    food: Math.floor(Number.isFinite(food) ? food : 0),
    lastClaimDate,
    streak: Number.isInteger(value.streak) && value.streak > 0 ? value.streak : 0,
    adoptedAt,
    pointerFollow: typeof value.pointerFollow === 'boolean' ? value.pointerFollow : true,
    rollsRemaining: Number.isInteger(value.rollsRemaining) && value.rollsRemaining >= 0 && value.rollsRemaining <= MAX_ROLLS
      ? value.rollsRemaining
      : MAX_ROLLS,
    maxRolls: MAX_ROLLS,
    candidateSpeciesId: value.candidateSpeciesId
      ? speciesIdForSave(value.candidateSpeciesId)
      : null,
    updatedAt: isValidTimestamp(value.updatedAt) ? value.updatedAt : '',
  }
}

function newAquariumState() {
  return {
    schemaVersion: 2,
    fish: null,
    food: 0,
    lastClaimDate: '',
    streak: 0,
    adoptedAt: localDate(),
    pointerFollow: true,
    rollsRemaining: MAX_ROLLS,
    maxRolls: MAX_ROLLS,
    candidateSpeciesId: null,
    updatedAt: '',
  }
}

function FishIllustration({ species, stage, biting }) {
  const { body, accent, fin, marking } = species.palette
  const commonTail = species.variant === 'betta' || species.variant === 'guppy'
    ? <path className="aquarium-fish-tail" d="M61 75 20 42q10 31 0 66z" />
    : species.variant === 'angelfish'
      ? <path className="aquarium-fish-tail" d="m61 75 18-45 7 45-7 45z" />
      : <path className="aquarium-fish-tail" d="M61 75 27 49q8 26 0 52z" />

  return (
    <svg
      className={`aquarium-fish aquarium-fish-${species.variant}${biting ? ' aquarium-fish-biting' : ''}`}
      style={{
        '--fish-scale': stage.scale,
        '--fish-color': body,
        '--fish-accent': accent,
        '--fish-fin': fin,
        '--fish-marking': marking,
      }}
      viewBox="0 0 240 150"
      role="img"
      aria-label={`${species.name} đang bơi trong hồ`}
    >
      {species.variant === 'seahorse' ? (
        <>
          <path className="aquarium-fish-body" d="M135 35c-25-12-50 4-48 28 1 14 13 19 12 33-1 12-13 17-13 29 0 12 16 17 26 8 6-6 3-14-4-13-5 0-4 6 0 6-11 3-11-10-2-16 19-13 13-33 17-45 4-14 20-20 24-30 3 10 16 14 25 11-8-17-20-25-37-24Z" />
          <path className="aquarium-fish-fin" d="M105 55q-26-11-37 4 16 15 38 8" />
          <path className="aquarium-fish-patch" d="M113 46q15 7 24 19M109 72q15 7 20 18" />
          <circle className="aquarium-fish-eye" cx="147" cy="45" r="3.5" />
          <path className="aquarium-fish-mouth" d="m160 43 10 2" />
        </>
      ) : species.variant === 'puffer' ? (
        <>
          <path className="aquarium-fish-spines" d="m78 45-5-14m23 6-2-16m24 15 4-16m20 23 12-12m-72 57-8 11m29-6-1 18m27-18 6 17m15-32 15 5" />
          <circle className="aquarium-fish-body" cx="123" cy="76" r="45" />
          {commonTail}
          <path className="aquarium-fish-patch" d="M92 92q29 18 59 0" />
          <circle className="aquarium-fish-eye" cx="153" cy="62" r="4" />
          <circle className="aquarium-fish-eye-glint" cx="154" cy="61" r="1.2" />
          <path className="aquarium-fish-mouth" d="m166 77 8 2-8 2" />
        </>
      ) : species.variant === 'whale' ? (
        <>
          <path className="aquarium-fish-tail" d="M59 79 25 56q7 22 0 42l34-13 17 13-4-18 4-18z" />
          <path className="aquarium-fish-body" d="M57 82c15-35 62-49 113-29 17 7 29 20 38 27-13 15-33 28-60 32-42 6-77-4-91-30Z" />
          <path className="aquarium-fish-patch" d="M91 58q14 18 6 39M139 61q17 8 18 31" />
          <path className="aquarium-fish-fin" d="M114 107q10 20 31 13l-9-20" />
          <circle className="aquarium-fish-eye" cx="183" cy="76" r="3.5" />
          <path className="aquarium-fish-mouth" d="m204 83 8 2-8 2" />
        </>
      ) : species.variant === 'shark' ? (
        <>
          <path className="aquarium-fish-tail" d="M61 77 30 50q9 25 0 50l31-18 18 16-5-21 5-21z" />
          <path className="aquarium-fish-body" d="M57 82c15-27 55-38 99-29l23-5-13 13q20 8 36 17-16 10-36 17l13 13-24-5c-43 10-83 0-98-21Z" />
          <path className="aquarium-fish-fin" d="m111 57 23-34 14 40m-22 30 26 28 13-37" />
          <path className="aquarium-fish-patch aquarium-fish-shark-gills" d="M154 70v17m8-19v21m8-18v17" />
          <path className="aquarium-fish-teeth" d="m198 75 4 4 4-4 4 4" />
          <circle className="aquarium-fish-eye" cx="183" cy="68" r="3.5" />
          <path className="aquarium-fish-mouth" d="M194 83q8 3 16-1" />
        </>
      ) : species.variant === 'arowana' ? (
        <>
          <path className="aquarium-fish-tail" d="M55 76 25 52q8 24 0 48l30-20 15 13-3-17 3-17z" />
          <path className="aquarium-fish-body" d="M52 77c18-23 69-31 119-18 18 5 30 13 39 18-9 8-21 15-39 19-50 12-101 4-119-19Z" />
          <path className="aquarium-fish-fin" d="M96 56q48-18 91-4l-15 12m-72 27q45 17 87 5l-18-13" />
          <path className="aquarium-fish-patch aquarium-fish-arowana-scales" d="M88 68h5m11-8h5m11-2h5m11 1h5m11 2h5m11 2h5m-69 20h5m11 7h5m11 2h5m11-1h5m11-2h5m11-2h5" />
          <circle className="aquarium-fish-eye" cx="181" cy="71" r="3.5" />
          <path className="aquarium-fish-mouth" d="m204 76 8 2-8 2" />
          <path className="aquarium-fish-whisker" d="m205 75 10-4m-10 8 10 4" />
        </>
      ) : species.variant === 'tang' ? (
        <>
          <path className="aquarium-fish-tail" d="M61 75 28 44v62z" />
          <path className="aquarium-fish-body" d="M56 75c14-36 71-49 119-17 13 9 21 17 27 17-6 0-14 8-27 17-48 32-105 19-119-17Z" />
          <path className="aquarium-fish-fin" d="M110 44q25-23 48-10l-25 30M112 105q23 24 48 12l-27-28" />
          <path className="aquarium-fish-patch aquarium-fish-tang-mark" d="M100 48q20 27 0 54" />
          <circle className="aquarium-fish-eye" cx="179" cy="69" r="4" />
          <path className="aquarium-fish-mouth" d="m201 74 8 2-8 2" />
        </>
      ) : (
        <>
          {commonTail}
          <path className="aquarium-fish-body" d="M59 75c14-36 71-49 119-17 13 9 21 17 27 17-6 0-14 8-27 17-48 32-105 19-119-17Z" />
          {species.variant === 'angelfish' && <path className="aquarium-fish-fin" d="m112 51 7-36 21 38m-27 42 8 37 22-41" />}
          {species.variant === 'betta' && <path className="aquarium-fish-fin aquarium-fish-betta-fin" d="M113 48q16-39 49-27-5 28-31 43m-18 33q16 39 49 27-5-28-31-43" />}
          {species.variant === 'lionfish' && <path className="aquarium-fish-spines" d="m87 50-21-25m38 17-9-32m28 27 8-30m22 40 22-25m-83 73-21 25m38-17-9 32m28-27 8 30m22-40 22 25" />}
          {species.variant === 'guppy' && <path className="aquarium-fish-fin aquarium-fish-guppy-fin" d="m99 54-15-18 30 11m-15 49-15 18 30-11" />}
          {species.variant.startsWith('clownfish') && <path className="aquarium-fish-patch aquarium-fish-clown-stripes" d="M83 54q11 21 0 42M151 48q12 27 0 54" />}
          {species.variant === 'koi' && <path className="aquarium-fish-patch aquarium-fish-koi-mark" d="M91 51q-10 15 0 27m44-31q-9 16 0 29" />}
          {species.variant === 'lionfish' && <path className="aquarium-fish-patch" d="M85 55q11 20 0 40m28-48q11 27 0 55m29-54q11 25 0 51" />}
          {species.variant === 'betta' && <path className="aquarium-fish-patch aquarium-fish-mark-fine" d="M99 65q22-13 47-9m-47 37q22 13 47 9" />}
          <path className="aquarium-fish-fin aquarium-fish-underfin" d="M112 103q20 28 43 17l-20-26" />
          <circle className="aquarium-fish-eye" cx="179" cy="69" r="4" />
          <circle className="aquarium-fish-eye-glint" cx="180" cy="68" r="1.2" />
          <path className="aquarium-fish-gill" d="M162 64q-8 11 0 22" />
          <path className="aquarium-fish-mouth" d="m202 74 8 2-8 2" />
        </>
      )}
    </svg>
  )
}

export default function AquariumPage() {
  const { user } = useAuth()
  const storageKey = `${STORAGE_PREFIX}${user?.uid || 'guest'}`
  const [aquarium, setAquarium] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [storageError, setStorageError] = useState('')
  const [nameDraft, setNameDraft] = useState('')
  const [feeding, setFeeding] = useState(false)
  const [rolling, setRolling] = useState(false)
  const [pelletWave, setPelletWave] = useState(0)
  const [feedAnimation, setFeedAnimation] = useState(null)
  const [pointerTarget, setPointerTarget] = useState(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [notice, setNotice] = useState('')
  const [syncStatus, setSyncStatus] = useState('local')
  const feedTimer = useRef(null)
  const rollTimer = useRef(null)
  const rollLock = useRef(false)
  const pointerIdleTimer = useRef(null)
  const feedLock = useRef(false)
  const aquariumRef = useRef(null)
  const tankRef = useRef(null)
  const fishPositionRef = useRef({ x: 50, y: 49 })
  const localRevisionRef = useRef(0)
  const syncSessionRef = useRef(0)
  const cloudReadyRef = useRef(false)
  const syncSaveRef = useRef(null)

  useEffect(() => {
    const session = syncSessionRef.current + 1
    syncSessionRef.current = session
    localRevisionRef.current = 0
    cloudReadyRef.current = false
    setLoaded(false)
    setAquarium(null)
    setNameDraft('')
    setStorageError('')
    setFeedAnimation(null)
    setPointerTarget(null)
    setRolling(false)
    setSyncStatus(user?.uid ? 'syncing' : 'local')
    fishPositionRef.current = { x: 50, y: 49 }
    feedLock.current = false
    rollLock.current = false
    aquariumRef.current = null
    window.clearTimeout(feedTimer.current)
    window.clearTimeout(rollTimer.current)
    window.clearTimeout(pointerIdleTimer.current)
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        const migrated = normalizeSavedAquarium(parsed)
        setAquarium(migrated)
        aquariumRef.current = migrated
        setNameDraft(migrated.fish?.name ?? '')
        if (JSON.stringify(parsed) !== JSON.stringify(migrated)) {
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(migrated))
          } catch (error) {
            console.error('[AquariumPage] Không thể cập nhật dữ liệu hồ cá:', error)
            setStorageError('Đã mở dữ liệu cũ nhưng không thể lưu bản nâng cấp vào localStorage.')
          }
        }
      } else {
        const initial = newAquariumState()
        aquariumRef.current = initial
        setAquarium(initial)
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(initial))
        } catch (error) {
          console.error('[AquariumPage] Không thể khởi tạo lượt quay:', error)
          setStorageError('Không thể lưu lượt quay vào localStorage. Hãy kiểm tra quyền lưu trữ của trình duyệt.')
        }
      }
    } catch (error) {
      console.error('[AquariumPage] Không thể đọc dữ liệu hồ cá:', error)
      setStorageError(error.message || 'Không thể đọc dữ liệu hồ cá trong trình duyệt.')
    } finally {
      setLoaded(true)
    }

    return () => {
      if (syncSessionRef.current === session) syncSessionRef.current += 1
    }
  }, [storageKey])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => {
      setPrefersReducedMotion(media.matches)
      if (media.matches) {
        setPointerTarget(null)
        fishPositionRef.current = { x: 50, y: 49 }
      }
    }
    updatePreference()
    media.addEventListener?.('change', updatePreference)
    return () => media.removeEventListener?.('change', updatePreference)
  }, [])

  useEffect(() => () => {
    window.clearTimeout(feedTimer.current)
    window.clearTimeout(rollTimer.current)
    window.clearTimeout(pointerIdleTimer.current)
  }, [])

  useEffect(() => {
    if (!feedAnimation) return undefined
    const advance = () => {
      if (feedAnimation.phase === 'drop') {
        setFeedAnimation((current) => current?.id === feedAnimation.id ? { ...current, phase: 'chase' } : current)
        return
      }
      if (feedAnimation.phase === 'chase') {
        setFeedAnimation((current) => current?.id === feedAnimation.id ? { ...current, phase: 'bite' } : current)
        return
      }

      const current = aquariumRef.current
      if (current?.food > 0) {
        const next = {
          ...current,
          food: current.food - 1,
          fish: { ...current.fish, xp: current.fish.xp + 5 },
        }
        const oldStage = getStage(current.fish.xp).level
        if (saveAquarium(next)) {
          const newStage = getStage(next.fish.xp)
          setNotice(newStage.level > oldStage
            ? `${current.fish.name} lên cấp ${newStage.level} — ${newStage.name}!`
            : `${current.fish.name} đã ăn và nhận thêm 5 XP.`)
        }
      }
      feedLock.current = false
      setFeeding(false)
      setFeedAnimation(null)
    }

    feedTimer.current = window.setTimeout(advance, feedAnimation.phase === 'drop' ? 720 : feedAnimation.phase === 'chase' ? 900 : 480)
    return () => window.clearTimeout(feedTimer.current)
  }, [feedAnimation])

  const today = localDate()
  const stage = useMemo(() => aquarium?.fish ? getStage(aquarium.fish.xp) : null, [aquarium])
  const speciesId = aquarium?.fish ? speciesIdForSave(aquarium.fish?.speciesId) : null
  const species = speciesId
    ? SPECIES.find((item) => item?.id === speciesId) ?? SPECIES[0]
    : null
  const candidateSpecies = aquarium?.candidateSpeciesId
    ? SPECIES.find((item) => item?.id === aquarium.candidateSpeciesId)
    : null
  const daysOwned = aquarium ? Math.max(1, dayNumber(today) - dayNumber(aquarium.adoptedAt) + 1) : 0
  const claimedToday = aquarium?.lastClaimDate === today
  const pointerFollowActive = Boolean(aquarium?.pointerFollow && !prefersReducedMotion)

  const queueFirestoreSave = (uid, state, revision, session) => {
    setSyncStatus('syncing')
    saveAquariumState(uid, state)
      .then(() => {
        if (syncSessionRef.current === session && localRevisionRef.current === revision) {
          setSyncStatus('synced')
        }
      })
      .catch((error) => {
        console.warn('[AquariumPage] Giữ dữ liệu hồ cá trên thiết bị; Firestore chưa đồng bộ:', error)
        if (syncSessionRef.current === session && localRevisionRef.current === revision) {
          setSyncStatus('local')
        }
      })
  }
  syncSaveRef.current = queueFirestoreSave

  const saveAquarium = (next) => {
    const updated = { ...next, updatedAt: new Date().toISOString() }
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(updated))
      aquariumRef.current = updated
      setAquarium(updated)
      setStorageError('')
      localRevisionRef.current += 1
      const revision = localRevisionRef.current
      const session = syncSessionRef.current
      if (user?.uid) {
        if (cloudReadyRef.current) queueFirestoreSave(user.uid, updated, revision, session)
        else setSyncStatus('syncing')
      } else {
        setSyncStatus('local')
      }
      return true
    } catch (error) {
      console.error('[AquariumPage] Không thể lưu hồ cá:', error)
      setStorageError('Không thể lưu vào localStorage. Hãy kiểm tra dung lượng hoặc quyền lưu trữ của trình duyệt.')
      return false
    }
  }

  useEffect(() => {
    if (!loaded) return
    const uid = user?.uid
    if (!uid) {
      cloudReadyRef.current = true
      setSyncStatus('local')
      return
    }

    const session = syncSessionRef.current
    const startingRevision = localRevisionRef.current
    setSyncStatus('syncing')

    loadAquariumState(uid)
      .then((remoteState) => {
        if (syncSessionRef.current !== session) return
        const localState = aquariumRef.current
        const revision = localRevisionRef.current
        cloudReadyRef.current = true

        if (revision !== startingRevision) {
          if (localState) syncSaveRef.current?.(uid, localState, revision, session)
          else setSyncStatus('local')
          return
        }

        if (remoteState) {
          const remote = normalizeSavedAquarium(remoteState)
          const localUpdatedAt = Date.parse(localState?.updatedAt ?? '')
          const remoteUpdatedAt = Date.parse(remote.updatedAt)
          const localIsNewer = localState
            && Number.isFinite(localUpdatedAt)
            && (!Number.isFinite(remoteUpdatedAt) || localUpdatedAt > remoteUpdatedAt)

          if (localIsNewer) {
            const updated = localState.updatedAt ? localState : { ...localState, updatedAt: new Date().toISOString() }
            aquariumRef.current = updated
            setAquarium(updated)
            try {
              window.localStorage.setItem(storageKey, JSON.stringify(updated))
            } catch (error) {
              console.error('[AquariumPage] Không thể cập nhật cache hồ cá:', error)
              setStorageError('Đã giữ hồ cá trên Firestore nhưng không thể cập nhật localStorage.')
            }
            syncSaveRef.current?.(uid, updated, revision, session)
            return
          }

          aquariumRef.current = remote
          setAquarium(remote)
          setNameDraft(remote.fish?.name ?? '')
          setStorageError('')
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(remote))
          } catch (error) {
            console.error('[AquariumPage] Không thể lưu cache hồ cá:', error)
            setStorageError('Đã tải hồ cá từ Firestore nhưng không thể lưu bản cache trên thiết bị.')
          }
          setSyncStatus('synced')
          return
        }

        if (localState) {
          const updated = localState.updatedAt ? localState : { ...localState, updatedAt: new Date().toISOString() }
          aquariumRef.current = updated
          setAquarium(updated)
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(updated))
          } catch (error) {
            console.error('[AquariumPage] Không thể cập nhật cache hồ cá:', error)
            setStorageError('Đã giữ hồ cá trên thiết bị nhưng không thể cập nhật localStorage.')
          }
          syncSaveRef.current?.(uid, updated, revision, session)
          return
        }

        setSyncStatus('local')
      })
      .catch((error) => {
        console.warn('[AquariumPage] Firestore không khả dụng; tiếp tục dùng dữ liệu trên thiết bị:', error)
        if (syncSessionRef.current !== session) return
        cloudReadyRef.current = true
        setSyncStatus('local')
      })
  }, [loaded, storageKey, user?.uid])

  const rollFish = () => {
    const current = aquariumRef.current
    if (!current || current.rollsRemaining < 1 || rollLock.current || feedLock.current) return
    rollLock.current = true
    setRolling(true)
    try {
      const species = rollWeightedSpecies()
      const next = {
        ...current,
        candidateSpeciesId: species.id,
        rollsRemaining: current.rollsRemaining - 1,
      }
      if (saveAquarium(next)) setNotice(`Bạn quay được ${species.name} — ${species.rarity}.`)
    } finally {
      window.clearTimeout(rollTimer.current)
      rollTimer.current = window.setTimeout(() => {
        rollLock.current = false
        setRolling(false)
      }, 650)
    }
  }

  const adoptFish = () => {
    const current = aquariumRef.current
    if (!current || current.fish || !current.candidateSpeciesId || rollLock.current) return
    const species = SPECIES.find((item) => item?.id === current.candidateSpeciesId)
    if (!species) return
    const next = {
      ...current,
      fish: { speciesId: species.id, name: species.name, xp: 0 },
      candidateSpeciesId: null,
      adoptedAt: localDate(),
    }
    setNameDraft(species.name)
    if (saveAquarium(next)) setNotice(`Chào mừng ${species.name} đến với hồ cá của bạn!`)
  }

  const switchSpecies = () => {
    const current = aquariumRef.current
    if (!current?.fish || !current.candidateSpeciesId || rollLock.current || feedLock.current) return
    const species = SPECIES.find((item) => item?.id === current.candidateSpeciesId)
    if (!species) return
    rollLock.current = true
    try {
      if (!window.confirm(`Đổi ${current.fish.name} thành ${species.name}? Tên cá, XP, thức ăn và ngày đồng hành sẽ được giữ nguyên.`)) return
      const next = {
        ...current,
        fish: { ...current.fish, speciesId: species.id },
        candidateSpeciesId: null,
      }
      if (saveAquarium(next)) setNotice(`Đã đổi loài thành ${species.name}; tiến trình được giữ nguyên.`)
    } finally {
      rollLock.current = false
    }
  }

  const claimFood = () => {
    const current = aquariumRef.current
    if (!current || current.lastClaimDate === today || feedLock.current) return
    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const next = {
      ...current,
      food: current.food + DAILY_FOOD,
      lastClaimDate: today,
      streak: current.lastClaimDate === localDate(yesterdayDate) ? current.streak + 1 : 1,
    }
    if (saveAquarium(next)) setNotice(`Đã nhận ${DAILY_FOOD} viên thức ăn hôm nay.`)
  }

  const feedFish = () => {
    const current = aquariumRef.current
    if (!current || current.food < 1 || feedLock.current) return
    feedLock.current = true
    setFeeding(true)
    setPointerTarget(null)
    window.clearTimeout(pointerIdleTimer.current)
    setPelletWave((wave) => wave + 1)
    setFeedAnimation({
      id: `${Date.now()}-${Math.random()}`,
      phase: 'drop',
      targetX: 55,
      targetY: 56,
      heading: Math.atan2(56 - fishPositionRef.current.y, 55 - 12 - fishPositionRef.current.x) * (180 / Math.PI),
    })
  }

  const saveName = (event) => {
    event.preventDefault()
    const current = aquariumRef.current
    if (!current || feedLock.current) return
    const name = nameDraft.trim()
    if (!name) {
      setNotice('Tên cá không được để trống.')
      setNameDraft(current.fish.name)
      return
    }
    if (saveAquarium({ ...current, fish: { ...current.fish, name } })) {
      setNotice('Đã lưu tên mới cho cá.')
    }
  }

  const togglePointerFollow = () => {
    const current = aquariumRef.current
    if (!current || feedLock.current) return
    const enabled = !current.pointerFollow
    if (!enabled) setPointerTarget(null)
    if (saveAquarium({ ...current, pointerFollow: enabled })) {
      setNotice(enabled
        ? prefersReducedMotion ? 'Đã bật tùy chọn bơi theo chuột; đang tạm dừng theo cài đặt giảm chuyển động.' : 'Đã bật bơi theo chuột.'
        : 'Đã tắt bơi theo chuột.')
    }
  }

  const handleTankPointerMove = (event) => {
    if (!pointerFollowActive || feedLock.current || event.pointerType === 'touch') return
    const bounds = tankRef.current?.getBoundingClientRect()
    if (!bounds) return
    const x = Math.max(12, Math.min(88, ((event.clientX - bounds.left) / bounds.width) * 100))
    const y = Math.max(20, Math.min(72, ((event.clientY - bounds.top) / bounds.height) * 100))
    const previous = fishPositionRef.current
    const dx = x - previous.x
    const dy = y - previous.y
    const heading = Math.abs(dx) + Math.abs(dy) > 0.15
      ? Math.atan2(dy, dx) * (180 / Math.PI)
      : pointerTarget?.heading ?? 0
    fishPositionRef.current = { x, y }
    setPointerTarget({ x, y, heading })
    window.clearTimeout(pointerIdleTimer.current)
    pointerIdleTimer.current = window.setTimeout(() => setPointerTarget(null), 1800)
  }

  const handleTankPointerLeave = () => {
    setPointerTarget(null)
    fishPositionRef.current = { x: 50, y: 49 }
    window.clearTimeout(pointerIdleTimer.current)
  }

  const resetAquarium = () => {
    if (feedLock.current || rollLock.current) return
    if (!window.confirm('Reset hồ cá sẽ xóa cá, thức ăn và tiến trình trên trình duyệt này. Bạn có chắc muốn tiếp tục?')) return
    const next = newAquariumState()
    if (saveAquarium(next)) {
      setNameDraft('')
      setPointerTarget(null)
      setNotice(`Hồ cá đã được reset. Bạn có ${MAX_ROLLS} lượt quay mới.`)
    }
  }

  let fishX = 50
  let fishY = 49
  if (feedAnimation?.phase === 'chase' || feedAnimation?.phase === 'bite') {
    fishX = feedAnimation.targetX - 12
    fishY = feedAnimation.targetY
  } else if (pointerFollowActive && pointerTarget) {
    fishX = pointerTarget.x
    fishY = pointerTarget.y
  }
  const heading = feedAnimation?.heading ?? pointerTarget?.heading ?? 0
  const fishPose = {
    left: `${fishX}%`,
    top: `${fishY}%`,
    transform: 'translate(-50%, -50%)',
  }
  const fishIsCruising = !feedAnimation && (!pointerFollowActive || !pointerTarget)

  return (
    <>
      <PageHeader icon="aquarium" title="Hồ cá" description="Nhận nuôi cá, chăm sóc mỗi ngày và khám phá những loài cá mới." />
      <div className="aquarium-page">
        <p className={`aquarium-sync-status aquarium-sync-status-${syncStatus}`} role="status">
          <span aria-hidden="true" />
          {syncStatus === 'synced' ? 'Đã đồng bộ' : syncStatus === 'syncing' ? 'Đang đồng bộ…' : 'Lưu tạm trên máy'}
        </p>
        {storageError && <p className="aquarium-alert" role="alert">{storageError}</p>}
        {notice && <p className="aquarium-notice" role="status">{notice}</p>}
        {!loaded ? <p className="aquarium-loading muted" role="status">Đang mở hồ cá…</p> : !aquarium ? (
          <Card className="aquarium-adoption-card">
            <div className="aquarium-adoption">
              <span className="aquarium-adoption-icon" aria-hidden="true">🐠</span>
              <h2>{storageError ? 'Hồ cá cần được khôi phục' : 'Hồ cá của bạn đang chờ một cư dân'}</h2>
              <p className="muted">
                Dữ liệu localStorage hiện không thể mở. Reset sẽ tạo lại hồ cá và khôi phục {MAX_ROLLS} lượt quay.
              </p>
              <button type="button" className="btn btn-primary" onClick={resetAquarium}>
                Reset và khôi phục lượt quay
              </button>
            </div>
          </Card>
        ) : !aquarium.fish ? (
          <RollPanel
            aquarium={aquarium}
            candidate={candidateSpecies}
            rolling={rolling}
            storageError={storageError}
            onRoll={rollFish}
            onAdopt={adoptFish}
            onReset={resetAquarium}
          />
        ) : (
          <>
            <section className="aquarium-stat-grid" aria-label="Thông tin cá">
              <Stat label="Cá cưng" value={aquarium.fish.name} detail={species.name} />
              <Stat label="Độ hiếm" value={species.rarity} detail={species.variant} rarity={species.rarity} />
              <Stat label="Cấp độ" value={`Cấp ${stage.level}`} detail={stage.name} />
              <Stat label="Thức ăn" value={`${aquarium.food} viên`} detail={claimedToday ? 'Đã nhận hôm nay' : 'Có thể nhận +3 mỗi ngày'} />
              <Stat label="Lượt quay còn lại" value={`${aquarium.rollsRemaining}/${MAX_ROLLS}`} detail="Quay để thử đổi loài" />
              <Stat label="Ngày đồng hành" value={`${daysOwned} ngày`} detail={`Chuỗi nhận thức ăn: ${aquarium.streak} ngày`} />
            </section>

            <Card className="aquarium-tank-card">
              <div
                ref={tankRef}
                className="aquarium-tank"
                aria-label="Bể cá ảo. Di chuyển chuột trong bể để cá bơi theo."
                onPointerMove={handleTankPointerMove}
                onPointerLeave={handleTankPointerLeave}
              >
                <div className="aquarium-sunlight" />
                <div className="aquarium-bubbles" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
                <div className="aquarium-waterline" />
                <div className="aquarium-plant aquarium-plant-left" aria-hidden="true"><i /><i /><i /></div>
                <div className="aquarium-plant aquarium-plant-right" aria-hidden="true"><i /><i /><i /></div>
                <div className="aquarium-sand" />
                <div
                  className={`aquarium-fish-anchor${fishIsCruising ? ' aquarium-fish-anchor-cruising' : ''}`}
                  style={fishPose}
                  aria-hidden="true"
                >
                  <div className="aquarium-fish-facing" style={{ transform: `rotate(${heading}deg)` }}>
                    <FishIllustration species={species} stage={stage} biting={feedAnimation?.phase === 'bite'} />
                  </div>
                  <span className="aquarium-fish-label">{aquarium.fish.name}</span>
                </div>
                {feedAnimation && (
                  <>
                    {[0, 1, 2].map((item) => (
                      <span
                        className={`aquarium-pellet${feedAnimation.phase !== 'drop' ? ' aquarium-pellet-landed' : ''}`}
                        style={{
                          left: `${feedAnimation.targetX + (item - 1) * 2.6}%`,
                          top: '19%',
                          '--pellet-drift': `${(item - 1) * 11}px`,
                          '--pellet-drop': `${Math.max(48, feedAnimation.targetY * 3.6 - 68)}px`,
                          animationDelay: `${item * 80}ms`,
                        }}
                        key={`${pelletWave}-${item}`}
                        aria-hidden="true"
                      />
                    ))}
                    {feedAnimation.phase === 'bite' && (
                      <span
                        className="aquarium-bite-burst"
                        style={{ left: `${feedAnimation.targetX}%`, top: `${feedAnimation.targetY}%` }}
                        aria-hidden="true"
                      >
                        <i /><i /><i /><i /><b />
                      </span>
                    )}
                  </>
                )}
                <span className="aquarium-tank-caption">{species.name} · {stage.name}</span>
              </div>
              <div className="aquarium-growth">
                <div className="aquarium-growth-heading"><strong>XP phát triển</strong><span>{aquarium.fish.xp} XP · cấp {stage.level}</span></div>
                <div className="aquarium-xp-track" role="progressbar" aria-label="Tiến độ XP cấp hiện tại" aria-valuemin="0" aria-valuemax={stage.next - stage.threshold} aria-valuenow={stage.xpInStage}>
                  <span style={{ width: `${stage.progress}%` }} />
                </div>
                <div className="aquarium-growth-labels"><span>{stage.name}</span><span>{stage.maxGrowth ? 'Đã trưởng thành tối đa' : `Còn ${stage.next - aquarium.fish.xp} XP lên cấp`}</span></div>
              </div>
            </Card>

            <div className="aquarium-control-grid">
              <Card title="Chăm sóc cá">
                <div className="aquarium-actions">
                  <div className="aquarium-daily-claim">
                    <div><strong>Thức ăn hằng ngày</strong><p>{claimedToday ? 'Hôm nay bạn đã nhận thức ăn.' : `Nhận miễn phí +${DAILY_FOOD} viên thức ăn hôm nay.`}</p></div>
                    <button type="button" className="btn btn-secondary" onClick={claimFood} disabled={claimedToday || feeding}>{claimedToday ? 'Đã nhận' : 'Nhận thức ăn'}</button>
                  </div>
                  <button type="button" className="btn btn-primary aquarium-feed-button" onClick={feedFish} disabled={aquarium.food < 1 || feeding}>
                    {feedAnimation?.phase === 'drop' ? 'Thức ăn đang rơi…' : feedAnimation?.phase === 'chase' ? 'Cá đang bơi tới…' : feedAnimation?.phase === 'bite' ? 'Cá đang ăn…' : 'Cho ăn · 1 phần (+5 XP)'}
                  </button>
                  {aquarium.food < 1 && <p className="aquarium-help muted">Bạn đã hết thức ăn. Hãy nhận phần ăn hằng ngày.</p>}
                  <button
                    type="button"
                    className={`btn ${pointerFollowActive ? 'btn-primary' : 'btn-secondary'} aquarium-pointer-toggle`}
                    onClick={togglePointerFollow}
                    disabled={feeding}
                    aria-pressed={pointerFollowActive}
                  >
                    Bơi theo chuột: {pointerFollowActive ? 'Bật' : 'Tắt'}
                  </button>
                  {prefersReducedMotion && aquarium.pointerFollow && <p className="aquarium-help muted">Đang tạm dừng bơi theo chuột theo cài đặt giảm chuyển động của thiết bị.</p>}
                </div>
              </Card>

              <Card title="Tên và hồ cá">
                <div className="aquarium-actions">
                  <form className="aquarium-name-form" onSubmit={saveName}>
                    <label className="field" htmlFor="aquarium-fish-name"><span className="field-label">Tên cá</span></label>
                    <div className="aquarium-name-row"><input id="aquarium-fish-name" className="input" maxLength={24} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} /><button type="submit" className="btn btn-secondary" disabled={feeding}>Lưu tên</button></div>
                  </form>
                  <button type="button" className="btn btn-danger-ghost aquarium-reset-button" onClick={resetAquarium} disabled={feeding}>Reset hồ cá</button>
                </div>
              </Card>
            </div>
            <RollPanel
              aquarium={aquarium}
              candidate={candidateSpecies}
              rolling={rolling}
              storageError={storageError}
              onRoll={rollFish}
              onSwitchSpecies={switchSpecies}
              onReset={resetAquarium}
            />
          </>
        )}
      </div>
    </>
  )
}

function RollPanel({ aquarium, candidate, rolling, storageError, onRoll, onAdopt, onSwitchSpecies, onReset }) {
  const adopted = Boolean(aquarium.fish)
  const displayedSpecies = candidate
  const orderedSpecies = SPECIES.filter(Boolean).sort((left, right) => {
    const rarityOrder = { 'Huyền thoại': 0, 'Hiếm': 1, 'Khá hiếm': 2, 'Thường': 3 }
    return rarityOrder[left.rarity] - rarityOrder[right.rarity] || left.weight - right.weight
  })
  const canRoll = aquarium.rollsRemaining > 0 && !rolling

  return (
    <Card className="aquarium-roll-card" title={adopted ? 'Vòng quay đổi loài' : 'Vòng quay nhận nuôi'}>
      <div className="aquarium-roll-content">
        <div className="aquarium-roll-heading">
          <div>
            <strong>Lượt quay còn lại: {aquarium.rollsRemaining}/{MAX_ROLLS}</strong>
            <p>{adopted
              ? 'Mỗi lượt quay mở một loài mới. Đổi loài sẽ giữ tên, XP, thức ăn và ngày đồng hành.'
              : 'Quay tối đa 6 lần, sau đó nhận nuôi loài bạn thích.'}</p>
          </div>
          {candidate && <span className={`aquarium-rarity aquarium-rarity-${candidate.rarity.toLowerCase().replaceAll(' ', '-')}`}>{candidate.rarity} · {candidate.weight}%</span>}
        </div>

        {displayedSpecies ? (
          <div className="aquarium-roll-result" aria-live="polite">
            <div className="aquarium-roll-preview-fish">
              <div className="aquarium-fish-facing" style={{ transform: 'rotate(0deg)' }}>
                <FishIllustration species={displayedSpecies} stage={{ ...STAGES[0], scale: 0.6 }} biting={false} />
              </div>
            </div>
            <div>
              <h3>{displayedSpecies.name}</h3>
              <p>{displayedSpecies.rarity} · xác suất {displayedSpecies.weight}%</p>
              {!adopted && <small>Nhận nuôi để bắt đầu chăm sóc chú cá này.</small>}
            </div>
          </div>
        ) : (
          <p className="aquarium-roll-empty muted">Nhấn quay để chọn một loài trong bộ sưu tập.</p>
        )}

        <div className="aquarium-roll-actions">
          <button type="button" className="btn btn-primary" onClick={onRoll} disabled={!canRoll || Boolean(storageError)}>
            {rolling ? 'Đang quay…' : `🎲 Quay cá · ${aquarium.rollsRemaining}/${MAX_ROLLS}`}
          </button>
          {candidate && (adopted ? (
            <button type="button" className="btn btn-secondary" onClick={onSwitchSpecies} disabled={rolling}>
              Đổi sang loài này
            </button>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={onAdopt} disabled={rolling || Boolean(storageError)}>
              Nhận nuôi cá này
            </button>
          ))}
          {!adopted && aquarium.rollsRemaining === 0 && !candidate && (
            <button type="button" className="btn btn-secondary" onClick={onReset}>Reset · nhận lại 6 lượt</button>
          )}
        </div>

        <details className="aquarium-roll-odds">
          <summary>Tỷ lệ và độ hiếm của 14 loài · tổng 100%</summary>
          <ul>
            {orderedSpecies.map((species) => (
              <li key={species.id}>
                <span><i style={{ backgroundColor: species.palette.body }} />{species.name}</span>
                <span>{species.rarity}</span>
                <strong>{species.weight}%</strong>
              </li>
            ))}
          </ul>
          <small>Ba loài thường đã được cân chỉnh lần lượt 16% / 15% / 14% để tổng xác suất đạt đúng 100%.</small>
        </details>
      </div>
    </Card>
  )
}

function Stat({ label, value, detail, rarity }) {
  return (
    <article className="aquarium-stat">
      <p>{label}</p>
      <strong>{value}</strong>
      <small className={rarity ? `aquarium-rarity aquarium-rarity-${rarity.toLowerCase().replaceAll(' ', '-')}` : undefined}>{detail}</small>
    </article>
  )
}
