import { isValidIsoDate } from './calendarUtils'

export function eventToCalendarItem(event) {
  return {
    id: `event:${event.id}`,
    type: 'event',
    date: event.date,
    startTime: event.startTime ?? '',
    endTime: event.endTime ?? '',
    title: event.title,
    scope: event.scope,
    color: event.color ?? null,
    source: event,
  }
}

export function buildTaskProjectCalendarItems(tasks, projects) {
  const items = []

  tasks.forEach((task) => {
    if (!isValidIsoDate(task.deadline)) return
    items.push({
      id: `task:${task.id}`,
      type: 'task',
      date: task.deadline,
      startTime: '',
      endTime: '',
      title: task.title,
      source: task,
    })
  })

  projects.forEach((project) => {
    if (isValidIsoDate(project.startDate)) {
      items.push({
        id: `project-start:${project.id}`,
        type: 'project',
        milestone: 'Bắt đầu',
        date: project.startDate,
        startTime: '',
        endTime: '',
        title: project.name,
        source: project,
      })
    }
    if (isValidIsoDate(project.deadline)) {
      items.push({
        id: `project-deadline:${project.id}`,
        type: 'project',
        milestone: 'Deadline',
        date: project.deadline,
        startTime: '',
        endTime: '',
        title: project.name,
        source: project,
      })
    }
  })

  return items
}