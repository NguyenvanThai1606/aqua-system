import assert from 'node:assert/strict'
import test from 'node:test'
import { getEventMovePatch } from './calendarDragUtils.js'

test('moving an Event to a date preserves its all-day or timed values', () => {
  assert.deepEqual(
    getEventMovePatch({ date: '2026-11-11', startTime: '', endTime: '' }, '2026-11-12'),
    { date: '2026-11-12' },
  )
  assert.deepEqual(
    getEventMovePatch({ date: '2026-11-11', startTime: '09:00', endTime: '10:15' }, '2026-11-12'),
    { date: '2026-11-12' },
  )
})

test('moving a timed Event preserves its duration and accepts midnight as the day boundary', () => {
  assert.deepEqual(
    getEventMovePatch({ date: '2026-11-11', startTime: '09:15', endTime: '10:00' }, '2026-11-11', '11:30'),
    { date: '2026-11-11', startTime: '11:30', endTime: '12:15' },
  )
  assert.deepEqual(
    getEventMovePatch({ date: '2026-11-11', startTime: '22:30', endTime: '23:00' }, '2026-11-11', '23:30'),
    { date: '2026-11-11', startTime: '23:30', endTime: '00:00' },
  )
})

test('rejects invalid dates, all-day-to-time drops, and moves that cross midnight', () => {
  assert.equal(getEventMovePatch({ date: '2026-11-11', startTime: '', endTime: '' }, 'bad-date', '09:00'), null)
  assert.equal(getEventMovePatch({ date: '2026-11-11', startTime: '', endTime: '' }, '2026-11-12', '09:00'), null)
  assert.equal(getEventMovePatch({ date: '2026-11-11', startTime: '22:30', endTime: '23:30' }, '2026-11-11', '23:30'), null)
})

test('returns an empty patch for a no-op drop', () => {
  assert.deepEqual(
    getEventMovePatch({ date: '2026-11-11', startTime: '09:00', endTime: '10:00' }, '2026-11-11', '09:00'),
    {},
  )
})