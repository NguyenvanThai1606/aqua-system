import { useState } from 'react'
import { WEEKDAY_LABELS_SHORT } from '../../data/calendarMeta'
import { eventsForDate, getMonthMatrix } from '../../utils/calendarUtils'
import cx from '../../utils/cx'
import Icon from '../Icon'
import CalendarEntryButton from './CalendarEntryButton'
import { CALENDAR_EVENT_DRAG_TYPE } from '../../utils/calendarDragUtils'

const MAX_VISIBLE_PER_DAY = 3

export default function MonthView({
  cursor,
  entries,
  onSelectDay,
  onOpenEntry,
  onCreateAllDay,
  canDragEvent,
  onMoveEvent,
  draggingEventId,
  onDragStart,
  onDragEnd,
}) {
  const weeks = getMonthMatrix(cursor)
  const [activeDropDate, setActiveDropDate] = useState(null)

  return (
    <div className="calendar-month">
      <div className="calendar-month-headrow">
        {WEEKDAY_LABELS_SHORT.map((label) => (
          <div key={label} className="calendar-month-headcell">
            {label}
          </div>
        ))}
      </div>

      <div className="calendar-month-grid">
        {weeks.flat().map((cell) => {
          const dayEvents = eventsForDate(entries, cell.iso)
          const visible = dayEvents.slice(0, MAX_VISIBLE_PER_DAY)
          const hiddenCount = dayEvents.length - visible.length

          return (
            <div
              key={cell.iso}
              className={cx(
                'calendar-month-cell',
                !cell.inCurrentMonth && 'calendar-month-cell-muted',
                cell.isToday && 'calendar-month-cell-today',
                activeDropDate === cell.iso && 'calendar-month-cell-drop-target',
              )}
              onDragOver={(event) => {
                if (!Array.from(event.dataTransfer.types).includes(CALENDAR_EVENT_DRAG_TYPE)) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setActiveDropDate(cell.iso)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setActiveDropDate(null)
              }}
              onDrop={(event) => {
                const eventId = event.dataTransfer.getData(CALENDAR_EVENT_DRAG_TYPE)
                if (!eventId) return
                event.preventDefault()
                setActiveDropDate(null)
                onMoveEvent(eventId, cell.iso)
              }}
            >
              <button
                type="button"
                className="calendar-month-daynum"
                onClick={() => onSelectDay(cell.date)}
              >
                {cell.date.getDate()}
              </button>

              <div className="calendar-month-events">
                {visible.map((event) => {
                  return (
                    <CalendarEntryButton
                      key={event.id}
                      entry={event}
                      onOpen={onOpenEntry}
                      compact
                      draggable={event.type === 'event' && canDragEvent(event.source)}
                      dragging={event.source.id === draggingEventId}
                      onDragStart={onDragStart}
                      onDragEnd={onDragEnd}
                    />
                  )
                })}
                {hiddenCount > 0 && (
                  <button
                    type="button"
                    className="calendar-event-more"
                    onClick={() => onSelectDay(cell.date)}
                  >
                    +{hiddenCount} mục khác
                  </button>
                )}
              </div>
              <button
                type="button"
                className="calendar-month-create"
                aria-label={`Tạo sự kiện cả ngày ${cell.date.toLocaleDateString('vi-VN')}`}
                onClick={() => onCreateAllDay(cell.date)}
              >
                <Icon name="plus" size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
