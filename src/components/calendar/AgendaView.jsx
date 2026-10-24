import { formatDayTitle, toISODate } from '../../utils/calendarUtils'
import CalendarEntryButton from './CalendarEntryButton'

export default function AgendaView({ cursor, entries, onOpenEntry }) {
  const startDate = toISODate(cursor)
  const upcoming = entries
    .filter((entry) => entry.date >= startDate)
    .slice()
    .sort((a, b) => `${a.date}${a.startTime || ''}${a.title}`.localeCompare(`${b.date}${b.startTime || ''}${b.title}`))
  const groups = upcoming.reduce((result, event) => {
    const dayEvents = result.get(event.date) ?? []
    dayEvents.push(event)
    result.set(event.date, dayEvents)
    return result
  }, new Map())

  if (groups.size === 0) {
    return <p className="calendar-agenda-empty muted">Không có sự kiện sắp tới khớp với bộ lọc.</p>
  }

  return (
    <div className="calendar-agenda">
      {[...groups].map(([iso, dayEvents]) => (
        <section key={iso} className="calendar-agenda-day">
          <h2>{formatDayTitle(new Date(`${iso}T00:00:00`))}</h2>
          <ul>
            {dayEvents.map((event) => {
              return (
                <li key={event.id}>
                  <CalendarEntryButton entry={event} onOpen={onOpenEntry} />
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}