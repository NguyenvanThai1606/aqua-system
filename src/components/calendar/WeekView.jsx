import { getWeekDays, eventsForDate, toISODate } from '../../utils/calendarUtils'
import TimeGrid from './TimeGrid'

export default function WeekView({
  cursor,
  entries,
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
  const days = getWeekDays(cursor)
  const eventsByDate = Object.fromEntries(
    days.map((day) => {
      const iso = toISODate(day)
      return [iso, eventsForDate(entries, iso)]
    }),
  )

  return (
    <TimeGrid
      days={days}
      eventsByDate={eventsByDate}
      onSelectDay={onSelectDay}
      onOpenEntry={onOpenEntry}
      onCreateAtTime={onCreateAtTime}
      onCreateAllDay={onCreateAllDay}
      canDragEvent={canDragEvent}
      onMoveEvent={onMoveEvent}
      draggingEventId={draggingEventId}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    />
  )
}
