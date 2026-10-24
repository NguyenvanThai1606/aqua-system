import Icon from '../Icon'
import { EVENT_SCOPES, WEEKDAY_LABELS_SHORT } from '../../data/calendarMeta'
import { formatMonthTitle, getMonthMatrix, isSameDay, toISODate } from '../../utils/calendarUtils'

export default function CalendarSidebar({
  cursor,
  entries,
  visibleScopes,
  visibleTypes,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onToggleScope,
  onToggleType,
}) {
  const days = getMonthMatrix(cursor).flat()

  return (
    <aside className="calendar-sidebar" aria-label="Điều hướng lịch">
      <section className="calendar-mini" aria-label="Chọn ngày">
        <div className="calendar-mini-header">
          <h2>{formatMonthTitle(cursor)}</h2>
          <div className="calendar-mini-nav">
            <button type="button" className="icon-btn" onClick={onPrevMonth} aria-label="Tháng trước">
              <Icon name="chevronLeft" size={16} />
            </button>
            <button type="button" className="icon-btn" onClick={onNextMonth} aria-label="Tháng sau">
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>

        <div className="calendar-mini-grid" role="grid" aria-label={formatMonthTitle(cursor)}>
          {WEEKDAY_LABELS_SHORT.map((label) => (
            <span key={label} className="calendar-mini-weekday" role="columnheader">
              {label}
            </span>
          ))}
          {days.map((cell) => {
            const eventCount = entries.filter((entry) => entry.date === cell.iso).length
            const selected = isSameDay(cell.date, cursor)
            return (
              <button
                key={cell.iso}
                type="button"
                role="gridcell"
                aria-label={`${cell.date.toLocaleDateString('vi-VN')}${eventCount ? `, ${eventCount} sự kiện` : ''}`}
                aria-pressed={selected}
                className={[
                  'calendar-mini-day',
                  !cell.inCurrentMonth && 'calendar-mini-day-muted',
                  cell.isToday && 'calendar-mini-day-today',
                  selected && 'calendar-mini-day-selected',
                ].filter(Boolean).join(' ')}
                onClick={() => onSelectDate(cell.date)}
              >
                {cell.date.getDate()}
                {eventCount > 0 && <span className="calendar-mini-dot" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </section>

      <section className="calendar-scope-list" aria-labelledby="calendar-scope-heading">
        <h2 id="calendar-scope-heading">Loại lịch</h2>
        {[
          { id: 'event', label: 'Sự kiện' },
          { id: 'task', label: 'Công việc' },
          { id: 'project', label: 'Dự án' },
        ].map((type) => (
          <label key={type.id} className="calendar-scope-option">
            <input
              type="checkbox"
              checked={visibleTypes[type.id]}
              onChange={() => onToggleType(type.id)}
            />
            <span className={`calendar-scope-swatch calendar-scope-swatch-${type.id}`} />
            <span>{type.label}</span>
          </label>
        ))}
        <h2 className="calendar-scope-subheading">Phạm vi sự kiện</h2>
        {EVENT_SCOPES.map((scope) => (
          <label key={scope.id} className="calendar-scope-option">
            <input
              type="checkbox"
              checked={visibleScopes[scope.id]}
              onChange={() => onToggleScope(scope.id)}
            />
            <span className={`calendar-scope-swatch calendar-scope-swatch-${scope.tone}`} />
            <span>{scope.label}</span>
          </label>
        ))}
      </section>
      <p className="calendar-sidebar-hint muted">Ngày đã chọn: {toISODate(cursor)}</p>
    </aside>
  )
}