import { getEventColorMeta, getScopeMeta } from '../../data/calendarMeta'
import { formatTimeRange } from '../../utils/calendarUtils'
import { CALENDAR_EVENT_DRAG_TYPE } from '../../utils/calendarDragUtils'

function entryLabel(entry) {
  if (entry.type === 'task') return 'Công việc'
  if (entry.type === 'project') return `Dự án · ${entry.milestone}`
  return 'Sự kiện'
}

export default function CalendarEntryButton({
  entry,
  onOpen,
  compact = false,
  allDay = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  dragging = false,
}) {
  const scope = entry.type === 'event' ? getScopeMeta(entry.scope) : null
  const color = entry.type === 'event' ? getEventColorMeta(entry.color) : null
  const style = color ? { '--calendar-entry-color': color.value } : undefined

  return (
    <button
      type="button"
      className={[
        'calendar-entry',
        `calendar-entry-${entry.type}`,
        scope && `calendar-entry-${scope.tone}`,
        compact && 'calendar-entry-compact',
        allDay && 'calendar-entry-all-day',
        dragging && 'calendar-entry-dragging',
      ].filter(Boolean).join(' ')}
      style={style}
      draggable={draggable}
      onDragStart={(event) => {
        if (!draggable || entry.type !== 'event') return
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData(CALENDAR_EVENT_DRAG_TYPE, entry.source.id)
        event.dataTransfer.setDragImage(event.currentTarget, 18, 18)
        onDragStart?.(entry.source.id)
      }}
      onDragEnd={() => onDragEnd?.()}
      title={`${entryLabel(entry)} · ${entry.title}${entry.type === 'event' && entry.startTime ? ` · ${formatTimeRange(entry.startTime, entry.endTime)}` : ''}`}
      onClick={(event) => {
        event.stopPropagation()
        onOpen(entry)
      }}
    >
      {entry.type === 'event' && entry.startTime && !allDay && (
        <span className="calendar-entry-time">{formatTimeRange(entry.startTime, entry.endTime)}</span>
      )}
      <span className="calendar-entry-label">{entryLabel(entry)}</span>
      <span className="calendar-entry-title">{entry.title}</span>
      {entry.type === 'event' && entry.source.location && (
        <span className="calendar-entry-location">{entry.source.location}</span>
      )}
    </button>
  )
}