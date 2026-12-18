import TimeGrid from './TimeGrid'
import { eventsForDate, toISODate } from '../../utils/calendarUtils'

export default function DayView({
  cursor,
  entries,
  onOpenEntry,
  onCreateAtTime,
  onCreateAllDay,
  canDragEvent,
  onMoveEvent,
  draggingEventId,
  onDragStart,
  onDragEnd,
}) {
  const iso = toISODate(cursor)
  const dayEvents = eventsForDate(entries, iso)

  return (
    <TimeGrid
      days={[cursor]}
      eventsByDate={{ [iso]: dayEvents }}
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
