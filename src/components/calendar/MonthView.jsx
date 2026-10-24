import { WEEKDAY_LABELS_SHORT } from '../../data/calendarMeta'
import { eventsForDate, getMonthMatrix } from '../../utils/calendarUtils'
import cx from '../../utils/cx'
import Icon from '../Icon'
import CalendarEntryButton from './CalendarEntryButton'

const MAX_VISIBLE_PER_DAY = 3

export default function MonthView({ cursor, entries, onSelectDay, onOpenEntry, onCreateAllDay }) {
  const weeks = getMonthMatrix(cursor)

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
              )}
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
            </div>
          )
        })}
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
}
