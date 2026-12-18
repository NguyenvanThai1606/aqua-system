import { useMemo, useRef, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import Icon from '../components/Icon'
import ConfirmDialog from '../components/ConfirmDialog'
import CalendarToolbar from '../components/calendar/CalendarToolbar'
import MonthView from '../components/calendar/MonthView'
import WeekView from '../components/calendar/WeekView'
import DayView from '../components/calendar/DayView'
import YearView from '../components/calendar/YearView'
import AgendaView from '../components/calendar/AgendaView'
import CalendarSidebar from '../components/calendar/CalendarSidebar'
import EventFormModal from '../components/calendar/EventFormModal'
import EventDetailModal from '../components/calendar/EventDetailModal'
import TaskDetailModal from '../components/tasks/TaskDetailModal'
import ProjectDetailModal from '../components/projects/ProjectDetailModal'
import { useEvents } from '../utils/eventsContext'
import { useTasks } from '../utils/tasksContext'
import { useProjects } from '../utils/projectsContext'
import { useAuth } from '../utils/authContext'
import { useToast } from '../utils/toastContext'
import { resolveDisplayName } from '../services/userService'
import { addDays, addMonths, isValidIsoDate, toISODate } from '../utils/calendarUtils'
import { buildTaskProjectCalendarItems, eventToCalendarItem } from '../utils/calendarItems'
import { getEventMovePatch } from '../utils/calendarDragUtils'
import { DEFAULT_VIEW, EVENT_SCOPES } from '../data/calendarMeta'
import '../styles/calendar.css'

/** Sự kiện mà user hiện tại được phép sửa/xóa — chủ sự kiện cá nhân, hoặc admin trên sự kiện chung. */
function canManageEvent(event, user, isAdmin) {
  if (!event || !user) return false
  if (event.scope === 'company') return isAdmin
  return event.ownerId === user.uid
}

export default function CalendarPage() {
  const { events, loading, error: eventsError, retry, addEvent, patchEvent, removeEvent } = useEvents()
  const { tasks, loading: tasksLoading, patchTask, toggleChecklistItem } = useTasks()
  const { projects, loading: projectsLoading, patchProject } = useProjects()
  const { user, isAdmin } = useAuth()
  const toast = useToast()

  const [view, setView] = useState(DEFAULT_VIEW)
  const [cursor, setCursor] = useState(() => new Date())
  const [formOpen, setFormOpen] = useState(false)
  const [formDefaultDate, setFormDefaultDate] = useState(null)
  const [formDefaultStartTime, setFormDefaultStartTime] = useState('08:00')
  const [formDefaultEndTime, setFormDefaultEndTime] = useState('09:00')
  const [editingEvent, setEditingEvent] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedTaskId, setSelectedTaskId] = useState(null)
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [search, setSearch] = useState('')
  const [visibleScopes, setVisibleScopes] = useState(() =>
    Object.fromEntries(EVENT_SCOPES.map((scope) => [scope.id, true])),
  )
  const [visibleTypes, setVisibleTypes] = useState({ event: true, task: true, project: true })
  const [draggingEventId, setDraggingEventId] = useState(null)
  const [savingMoveId, setSavingMoveId] = useState(null)
  const movesInProgress = useRef(new Set())

  const selectedEvent = events.find((event) => event.id === selectedId) ?? null
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null
  const projectedItems = useMemo(
    () => buildTaskProjectCalendarItems(tasks, projects),
    [tasks, projects],
  )
  const visibleEntries = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi')
    const entries = [
      ...events.filter((event) => isValidIsoDate(event.date)).map(eventToCalendarItem),
      ...projectedItems,
    ]
    return entries.filter((entry) => {
      if (!visibleTypes[entry.type]) return false
      if (entry.type === 'event' && !visibleScopes[entry.scope]) return false
      if (!query) return true
      const source = entry.source
      const searchable = [source.title, source.name, source.location, source.description,
        source.assignee?.name, source.manager?.name, entry.milestone,
        ...(source.participants ?? []).map((person) => person.name),
      ].filter(Boolean).join(' ').toLocaleLowerCase('vi')
      return searchable.includes(query)
    })
  }, [events, projectedItems, search, visibleScopes, visibleTypes])

  const step = useMemo(() => {
    if (view === 'year') return (date, dir) => addMonths(date, dir * 12)
    if (view === 'month' || view === 'agenda') return (date, dir) => addMonths(date, dir)
    if (view === 'week') return (date, dir) => addDays(date, dir * 7)
    return (date, dir) => addDays(date, dir)
  }, [view])

  const openCreateForm = (date, startTime = '08:00', endTime = '09:00') => {
    setEditingEvent(null)
    setFormDefaultDate(date ? toISODate(date) : toISODate(cursor))
    setFormDefaultStartTime(startTime)
    setFormDefaultEndTime(endTime)
    setFormOpen(true)
  }

  const openCreateAtTime = (date, startTime) => {
    const [hours, minutes] = startTime.split(':').map(Number)
    const endMinutes = Math.min(hours * 60 + minutes + 60, 24 * 60)
    const endTime = endMinutes === 24 * 60
      ? '00:00'
      : `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`
    openCreateForm(date, startTime, endTime)
  }

  const openEditForm = () => {
    setEditingEvent(selectedEvent)
    setSelectedId(null)
    setFormOpen(true)
  }

  const openCalendarEntry = (entry) => {
    if (entry.type === 'event') {
      setSelectedTaskId(null)
      setSelectedProjectId(null)
      setSelectedId(entry.source.id)
    } else if (entry.type === 'task') {
      setSelectedId(null)
      setSelectedProjectId(null)
      setSelectedTaskId(entry.source.id)
    } else {
      setSelectedId(null)
      setSelectedTaskId(null)
      setSelectedProjectId(entry.source.id)
    }
  }

  const moveEvent = async (eventId, targetDate, targetStartTime) => {
    if (movesInProgress.current.has(eventId)) return
    const event = events.find((item) => item.id === eventId)
    if (!canManageEvent(event, user, isAdmin)) return

    const patch = getEventMovePatch(event, targetDate, targetStartTime)
    if (patch === null) {
      toast.error('Không thể di chuyển sự kiện', {
        message: event && !event.startTime && !event.endTime
          ? 'Sự kiện cả ngày chỉ có thể di chuyển sang ngày khác, không thể đặt vào khung giờ.'
          : 'Thời lượng sự kiện vượt quá ngày đích. Sự kiện nhiều ngày chưa được hỗ trợ.',
      })
      return
    }
    if (Object.keys(patch).length === 0) return

    movesInProgress.current.add(eventId)
    setSavingMoveId(eventId)
    try {
      await patchEvent(eventId, patch)
      toast.success('Đã di chuyển sự kiện', { message: event.title })
    } catch (error) {
      toast.error('Không thể di chuyển sự kiện', {
        message: error instanceof Error ? error.message : 'Vị trí ban đầu được giữ nguyên. Vui lòng thử lại.',
      })
    } finally {
      movesInProgress.current.delete(eventId)
      setSavingMoveId(null)
      setDraggingEventId(null)
    }
  }

  const canDragEventItem = (event) => canManageEvent(event, user, isAdmin)

  const handleProjectPatch = async (patch) => {
    if (!selectedProject) return
    try {
      await patchProject(selectedProject.id, patch)
    } catch (error) {
      toast.error('Không thể cập nhật dự án', {
        message: error instanceof Error ? error.message : 'Vui lòng thử lại.',
      })
    }
  }

  const handleCalendarTaskPatch = async (patch) => {
    if (!selectedTask) return
    try {
      await patchTask(selectedTask.id, patch)
    } catch (error) {
      toast.error('Không thể cập nhật công việc', {
        message: error instanceof Error ? error.message : 'Vui lòng thử lại.',
      })
    }
  }

  const handleCalendarChecklistToggle = async (itemId) => {
    if (!selectedTask) return
    try {
      await toggleChecklistItem(selectedTask.id, itemId)
    } catch (error) {
      toast.error('Không thể cập nhật checklist', {
        message: error instanceof Error ? error.message : 'Vui lòng thử lại.',
      })
    }
  }

  const handleSubmit = async (input) => {
    const ownerName = user ? resolveDisplayName(user) : ''

    try {
      if (editingEvent) {
        await patchEvent(editingEvent.id, input)
        toast.success('Đã cập nhật sự kiện', { message: input.title })
      } else {
        await addEvent({ ...input, ownerId: user?.uid, ownerName })
        toast.success('Đã tạo sự kiện', { message: input.title })
      }
      setFormOpen(false)
      setEditingEvent(null)
    } catch (error) {
      toast.error(editingEvent ? 'Không thể cập nhật sự kiện' : 'Không thể tạo sự kiện', {
        message: error instanceof Error ? error.message : 'Vui lòng thử lại.',
      })
    }
  }

  const handleDelete = async () => {
    if (!selectedEvent) return
    const { title } = selectedEvent
    setDeleting(true)
    try {
      await removeEvent(selectedEvent.id)
      setConfirmOpen(false)
      setSelectedId(null)
      toast.success('Đã xóa sự kiện', { message: title })
    } catch (error) {
      toast.error('Không thể xóa sự kiện', {
        message: error instanceof Error ? error.message : 'Vui lòng thử lại.',
      })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        icon="calendar"
        title="Lịch"
        description="Quản lý sự kiện cá nhân và lịch chung công ty."
      />

      <Card className="calendar-card">
        <CalendarToolbar
          view={view}
          onViewChange={setView}
          cursor={cursor}
          onPrev={() => setCursor((current) => step(current, -1))}
          onNext={() => setCursor((current) => step(current, 1))}
          onToday={() => setCursor(new Date())}
          onCreate={() => openCreateForm(cursor)}
          search={search}
          onSearchChange={setSearch}
        />

        <div className="calendar-layout">
          <CalendarSidebar
            cursor={cursor}
            entries={visibleEntries}
            visibleScopes={visibleScopes}
            visibleTypes={visibleTypes}
            onSelectDate={setCursor}
            onPrevMonth={() => setCursor((current) => addMonths(current, -1))}
            onNextMonth={() => setCursor((current) => addMonths(current, 1))}
            onToggleScope={(scope) =>
              setVisibleScopes((current) => ({ ...current, [scope]: !current[scope] }))
            }
            onToggleType={(type) =>
              setVisibleTypes((current) => ({ ...current, [type]: !current[type] }))
            }
          />

          <main className="calendar-main" aria-live="polite">
            {loading || tasksLoading || projectsLoading ? (
              <p className="calendar-state muted" role="status">Đang tải lịch…</p>
            ) : eventsError ? (
              <div className="calendar-error" role="alert">
                <Icon name="warning" size={22} />
                <p>Không thể tải lịch. Kiểm tra kết nối rồi thử lại.</p>
                <button type="button" className="btn btn-secondary" onClick={retry}>Thử lại</button>
              </div>
            ) : (
              <>
                {view === 'month' && (
                  <MonthView
                    cursor={cursor}
                    entries={visibleEntries}
                    onSelectDay={(date) => {
                      setCursor(date)
                      setView('day')
                    }}
                    onOpenEntry={openCalendarEntry}
                    onCreateAllDay={(date) => openCreateForm(date, '', '')}
                    canDragEvent={canDragEventItem}
                    onMoveEvent={moveEvent}
                    draggingEventId={draggingEventId ?? savingMoveId}
                    onDragStart={setDraggingEventId}
                    onDragEnd={() => setDraggingEventId(null)}
                  />
                )}
                {view === 'week' && (
                  <WeekView
                    cursor={cursor}
                    entries={visibleEntries}
                    onSelectDay={(date) => {
                      setCursor(date)
                      setView('day')
                    }}
                    onOpenEntry={openCalendarEntry}
                    onCreateAtTime={openCreateAtTime}
                    onCreateAllDay={(date) => openCreateForm(date, '', '')}
                    canDragEvent={canDragEventItem}
                    onMoveEvent={moveEvent}
                    draggingEventId={draggingEventId ?? savingMoveId}
                    onDragStart={setDraggingEventId}
                    onDragEnd={() => setDraggingEventId(null)}
                  />
                )}
                {view === 'day' && (
                  <DayView
                    cursor={cursor}
                    entries={visibleEntries}
                    onOpenEntry={openCalendarEntry}
                    onCreateAtTime={openCreateAtTime}
                    onCreateAllDay={(date) => openCreateForm(date, '', '')}
                    canDragEvent={canDragEventItem}
                    onMoveEvent={moveEvent}
                    draggingEventId={draggingEventId ?? savingMoveId}
                    onDragStart={setDraggingEventId}
                    onDragEnd={() => setDraggingEventId(null)}
                  />
                )}
                {view === 'year' && (
                  <YearView
                    cursor={cursor}
                    entries={visibleEntries}
                    onSelectMonth={(date) => {
                      setCursor(date)
                      setView('month')
                    }}
                    onSelectDate={(date) => {
                      setCursor(date)
                      setView('day')
                    }}
                  />
                )}
                {view === 'agenda' && (
                  <AgendaView cursor={cursor} entries={visibleEntries} onOpenEntry={openCalendarEntry} />
                )}
              </>
            )}
          </main>
        </div>
      </Card>

      <EventFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingEvent(null)
        }}
        onSubmit={handleSubmit}
        event={editingEvent}
        defaultDate={formDefaultDate}
        defaultStartTime={formDefaultStartTime}
        defaultEndTime={formDefaultEndTime}
        canManageCompanyScope={isAdmin}
      />

      <EventDetailModal
        event={selectedEvent}
        open={Boolean(selectedEvent) && !confirmOpen && !formOpen}
        onClose={() => setSelectedId(null)}
        onEdit={openEditForm}
        onRequestDelete={() => setConfirmOpen(true)}
        canManage={canManageEvent(selectedEvent, user, isAdmin)}
      />

      <TaskDetailModal
        task={selectedTask}
        open={Boolean(selectedTask) && !formOpen}
        onClose={() => setSelectedTaskId(null)}
        onPatch={handleCalendarTaskPatch}
        onToggleChecklistItem={handleCalendarChecklistToggle}
        canDelete={false}
        canReassign={isAdmin}
        canUpdate={isAdmin || selectedTask?.assignee?.id === user?.uid}
      />

      <ProjectDetailModal
        project={selectedProject}
        open={Boolean(selectedProject) && !formOpen}
        onClose={() => setSelectedProjectId(null)}
        onPatch={handleProjectPatch}
        canEdit={isAdmin}
      />

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        busy={deleting}
        title="Xóa sự kiện?"
        description={
          selectedEvent
            ? `“${selectedEvent.title}” sẽ bị xóa khỏi lịch. Thao tác này không hoàn tác được.`
            : undefined
        }
        confirmLabel="Xóa"
      />
    </>
  )
}
