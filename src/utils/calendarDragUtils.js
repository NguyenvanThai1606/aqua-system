import { isValidIsoDate, isValidTime } from './calendarUtils.js'

export const CALENDAR_EVENT_DRAG_TYPE = 'application/x-aqua-calendar-event'

function toMinutes(value) {
  if (!isValidTime(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function fromMinutes(value) {
  if (value === 24 * 60) return '00:00'
  const hours = Math.floor(value / 60)
  const minutes = value % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/** Returns null when the destination cannot be represented in the single-day Event model. */
export function getEventMovePatch(event, targetDate, targetStartTime) {
  if (!event || !isValidIsoDate(targetDate)) return null

  const patch = {}
  if (event.date !== targetDate) patch.date = targetDate

  if (targetStartTime === undefined) return patch
  if (!event.startTime || !event.endTime || !isValidTime(targetStartTime)) return null

  const start = toMinutes(event.startTime)
  let end = toMinutes(event.endTime)
  const targetStart = toMinutes(targetStartTime)
  if (start === null || end === null || targetStart === null) return null
  if (end === 0 && start > 0) end = 24 * 60
  if (end < start) return null

  const targetEnd = targetStart + end - start
  if (targetEnd > 24 * 60) return null

  const nextEndTime = fromMinutes(targetEnd)
  if (event.date !== targetDate || event.startTime !== targetStartTime || event.endTime !== nextEndTime) {
    patch.date = targetDate
    patch.startTime = targetStartTime
    patch.endTime = nextEndTime
  }

  return patch
}