import { useEffect, useState } from 'react'
import CalendarEntryButton from './CalendarEntryButton'
import Icon from '../Icon'
import {
  getTimedEventLayout,
  isToday,
  toISODate,
} from '../../utils/calendarUtils'
import { CALENDAR_EVENT_DRAG_TYPE } from '../../utils/calendarDragUtils'
import cx from '../../utils/cx'

const HOUR_HEIGHT = 60
const SLOT_MINUTES = 30
const SLOTS_PER_DAY = 24 * 60 / SLOT_MINUTES

function formatTime(minutes) {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function layoutStyle(days) {
  return { gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))` }
}

export default function TimeGrid({
  days,
  eventsByDate,
  onSelectDay,
  onOpenEntry,
  onCreateAtTime,
  onCreateAllDay,
  canDragEvent,
  onMoveEvent,
  draggingEventId,
  onDragStart,
  onDragEnd,
}) {
  const [now, setNow] = useState(() => new Date())
  const [activeDropTarget, setActiveDropTarget] = useState(null)
  const gridStyle = layoutStyle(days)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div
      className={`calendar-time-view${days.length === 7 ? ' calendar-time-view-week' : ' calendar-time-view-day'}`}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActiveDropTarget(null)
      }}
    >
      <div className="calendar-time-head" style={gridStyle}>
        <span className="calendar-time-head-spacer" aria-hidden="true" />
        {days.map((day) => (
          <button
            key={toISODate(day)}
            type="button"
            className={cx(
              'calendar-time-day-head',
              isToday(day) && 'calendar-time-day-head-today',
              activeDropTarget === `${toISODate(day)}-day` && 'calendar-time-drop-target',
            )}
            onClick={() => onSelectDay?.(day)}
            onDragOver={(event) => {
              if (!Array.from(event.dataTransfer.types).includes(CALENDAR_EVENT_DRAG_TYPE)) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              setActiveDropTarget(`${toISODate(day)}-day`)
            }}
            onDrop={(event) => {
              const eventId = event.dataTransfer.getData(CALENDAR_EVENT_DRAG_TYPE)
              if (!eventId) return
              event.preventDefault()
              setActiveDropTarget(null)
              onMoveEvent(eventId, toISODate(day))
            }}
          >
            <span>{day.toLocaleDateString('vi-VN', { weekday: 'short' })}</span>
            <strong>{day.getDate()}</strong>
          </button>
        ))}
      </div>

      <div className="calendar-all-day-row" style={gridStyle}>
        <span className="calendar-all-day-label">Cả ngày</span>
        {days.map((day) => {
          const dateKey = toISODate(day)
          const allDay = getTimedEventLayout(eventsByDate[dateKey] ?? []).allDay
          return (
            <div
              key={dateKey}
              className={cx(
                'calendar-all-day-cell',
                activeDropTarget === `${dateKey}-day` && 'calendar-time-drop-target',
              )}
              onDragOver={(event) => {
                if (!Array.from(event.dataTransfer.types).includes(CALENDAR_EVENT_DRAG_TYPE)) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setActiveDropTarget(`${dateKey}-day`)
              }}
              onDrop={(event) => {
                const eventId = event.dataTransfer.getData(CALENDAR_EVENT_DRAG_TYPE)
                if (!eventId) return
                event.preventDefault()
                setActiveDropTarget(null)
                onMoveEvent(eventId, dateKey)
              }}
            >
              {allDay.map((event) => (
                <CalendarEntryButton
                  key={event.id}
                  entry={event}
                  onOpen={onOpenEntry}
                  allDay
                  draggable={event.type === 'event' && canDragEvent(event.source)}
                  dragging={event.source.id === draggingEventId}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                />
              ))}
              <button
                type="button"
                className="calendar-all-day-create"
                aria-label={`Tạo sự kiện cả ngày ${day.toLocaleDateString('vi-VN')}`}
                onClick={() => onCreateAllDay(day)}
              >
                <Icon name="plus" size={13} />
              </button>
            </div>
          )
        })}
      </div>

      {days.every((day) => (eventsByDate[toISODate(day)] ?? []).length === 0) && (
        <p className="calendar-time-empty muted">Chưa có sự kiện trong khoảng này. Chọn một ô giờ để tạo.</p>
      )}

      <div className="calendar-time-scroll">
        <div className="calendar-time-grid" style={gridStyle}>
          <div className="calendar-time-axis" aria-hidden="true">
            {Array.from({ length: 24 }, (_, hour) => (
              <span key={hour} className="calendar-time-hour-label" style={{ top: `${hour * HOUR_HEIGHT - 8}px` }}>
                {formatTime(hour * 60)}
              </span>
            ))}
          </div>

          {days.map((day) => {
            const dateKey = toISODate(day)
            const { timed } = getTimedEventLayout(eventsByDate[dateKey] ?? [])
            const isCurrentDay = isToday(day)
            const currentMinutes = now.getHours() * 60 + now.getMinutes()

            return (
              <div key={dateKey} className="calendar-time-day-column">
                <div className="calendar-time-slots">
                  {Array.from({ length: SLOTS_PER_DAY }, (_, slot) => {
                    const minutes = slot * SLOT_MINUTES
                    return (
                      <button
                        key={minutes}
                        type="button"
                        className={cx(
                          'calendar-time-slot',
                          activeDropTarget === `${dateKey}-${minutes}` && 'calendar-time-drop-target',
                        )}
                        style={{ gridRow: slot + 1 }}
                        aria-label={`Tạo sự kiện ${formatTime(minutes)}, ${day.toLocaleDateString('vi-VN')}`}
                        onClick={() => onCreateAtTime(day, formatTime(minutes))}
                        onDragOver={(event) => {
                          if (!Array.from(event.dataTransfer.types).includes(CALENDAR_EVENT_DRAG_TYPE)) return
                          event.preventDefault()
                          event.dataTransfer.dropEffect = 'move'
                          setActiveDropTarget(`${dateKey}-${minutes}`)
                        }}
                        onDrop={(event) => {
                          const eventId = event.dataTransfer.getData(CALENDAR_EVENT_DRAG_TYPE)
                          if (!eventId) return
                          event.preventDefault()
                          setActiveDropTarget(null)
                          onMoveEvent(eventId, dateKey, formatTime(minutes))
                        }}
                      />
                    )
                  })}
                </div>

                {timed.map(({ event, startMinutes, endMinutes, column, columnCount }) => (
                  <div
                    key={event.id}
                    className="calendar-timed-event-position"
                    style={{
                      top: `${startMinutes}px`,
                      height: `${Math.max(endMinutes - startMinutes, 2)}px`,
                      left: `calc(${column * 100 / columnCount}% + 2px)`,
                      width: `calc(${100 / columnCount}% - 4px)`,
                    }}
                  >
                    <CalendarEntryButton
                      entry={event}
                      onOpen={onOpenEntry}
                      draggable={event.type === 'event' && canDragEvent(event.source)}
                      dragging={event.source.id === draggingEventId}
                      onDragStart={onDragStart}
                      onDragEnd={onDragEnd}
                    />
                  </div>
                ))}

                {isCurrentDay && (
                  <div className="calendar-current-time" style={{ top: `${currentMinutes}px` }} aria-label="Giờ hiện tại">
                    <span />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}