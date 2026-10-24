import { getEventColorMeta, getScopeMeta, WEEKDAY_LABELS_SHORT } from '../../data/calendarMeta'
import { isSameDay, isToday, toISODate } from '../../utils/calendarUtils'

export default function YearView({ cursor, entries, onSelectMonth, onSelectDate }) {
  const year = cursor.getFullYear()
  const eventDates = new Map()
  entries.forEach((entry) => {
    const counts = eventDates.get(entry.date) ?? { total: 0, colors: [] }
    counts.total += 1
    if (entry.type === 'event') counts.colors.push({ color: entry.color, scope: entry.scope })
    eventDates.set(entry.date, counts)
  })

  return (
    <div className="calendar-year-grid">
      {Array.from({ length: 12 }, (_, month) => {
        const monthDate = new Date(year, month, 1)
        const leadingDays = (monthDate.getDay() + 6) % 7
        const dayCount = new Date(year, month + 1, 0).getDate()
        const cells = [
          ...Array(leadingDays).fill(null),
          ...Array.from({ length: dayCount }, (_, index) => new Date(year, month, index + 1)),
        ]
        const monthLabel = monthDate.toLocaleDateString('vi-VN', { month: 'long' })

        return (
          <section key={month} className="calendar-year-month" aria-label={`${monthLabel} ${year}`}>
            <button
              type="button"
              className="calendar-year-month-title"
              onClick={() => onSelectMonth(monthDate)}
            >
              {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
            </button>
            <div className="calendar-year-month-grid">
              {WEEKDAY_LABELS_SHORT.map((label) => (
                <span key={label} className="calendar-year-weekday">{label.slice(0, 1)}</span>
              ))}
              {cells.map((date, index) => {
                if (!date) return <span key={`blank-${index}`} aria-hidden="true" />
                const iso = toISODate(date)
                const dayItems = eventDates.get(iso)
                const eventCount = dayItems?.total ?? 0
                const markerColor = dayItems?.colors
                  .map(({ color, scope }) =>
                    getEventColorMeta(color)?.value ??
                    (getScopeMeta(scope).tone === 'info' ? 'var(--info)' : 'var(--primary)'),
                  )
                  .find(Boolean)
                return (
                  <button
                    key={iso}
                    type="button"
                    aria-label={`${date.toLocaleDateString('vi-VN')}${eventCount ? `, ${eventCount} sự kiện` : ''}`}
                    aria-current={isSameDay(date, cursor) ? 'date' : undefined}
                    className={[
                      'calendar-year-day',
                      isToday(date) && 'calendar-year-day-today',
                      isSameDay(date, cursor) && 'calendar-year-day-selected',
                      eventCount > 0 && 'calendar-year-day-has-events',
                    ].filter(Boolean).join(' ')}
                    style={markerColor ? { '--calendar-year-marker-color': markerColor } : undefined}
                    onClick={() => onSelectDate(date)}
                  >
                    {date.getDate()}
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}