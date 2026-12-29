import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import Icon from '../components/Icon'
import { DONE_STATUS, getStatusMeta } from '../data/taskMeta'
import { getProjectStatusMeta, isClosedStatus } from '../data/projectMeta'
import { useTasks } from '../utils/tasksContext'
import { useProjects } from '../utils/projectsContext'
import useUserProfiles from '../utils/useUserProfiles'
import {
  daysUntilDeadline as taskDaysUntil,
  formatDeadline,
  isOverdue,
  sortTasks,
} from '../utils/taskUtils'
import {
  daysUntilDeadline as projectDaysUntil,
  calculateProjectProgress,
  formatDate,
  isProjectOverdue,
  sortProjects,
} from '../utils/projectUtils'
import cx from '../utils/cx'
import '../styles/dashboard.css'

const NOTABLE_TASK_LIMIT = 6
const UPCOMING_PROJECT_LIMIT = 5
const DUE_SOON_DAYS = 7
const RECENT_ACTIVITY_LIMIT = 5

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function selectRecentActivity(tasks, projects) {
  return [
    ...tasks.map((task) => ({
      id: `task-${task.id}`,
      kind: 'task',
      title: task.title,
      createdAt: task.createdAt,
    })),
    ...projects.map((project) => ({
      id: `project-${project.id}`,
      kind: 'project',
      title: project.name,
      createdAt: project.createdAt,
    })),
  ]
    .filter((item) => item.createdAt)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, RECENT_ACTIVITY_LIMIT)
}

/** Mô tả deadline ngắn gọn cho danh sách dashboard. */
function taskDeadlineLabel(task) {
  const days = taskDaysUntil(task)
  if (days === null) return 'Chưa đặt hạn'
  if (isOverdue(task)) return `Quá hạn ${Math.abs(days)} ngày`
  if (days === 0) return 'Đến hạn hôm nay'
  if (days === 1) return 'Còn 1 ngày'
  if (days <= DUE_SOON_DAYS) return `Còn ${days} ngày`
  return formatDeadline(task.deadline)
}

/** Mô tả deadline ngắn gọn cho dự án trên dashboard. */
function projectDeadlineLabel(project) {
  const days = projectDaysUntil(project)
  if (days === null) return 'Chưa đặt'
  if (isProjectOverdue(project)) return `Quá hạn ${Math.abs(days)} ngày`
  if (days === 0) return 'Bàn giao hôm nay'
  if (days === 1) return 'Còn 1 ngày'
  return `Còn ${days} ngày`
}

/** Việc đáng chú ý: quá hạn → sắp đến hạn → đang làm. */
function selectNotableTasks(tasks) {
  const open = tasks.filter((task) => task.status !== DONE_STATUS)

  const notable = open.filter(
    (task) =>
      isOverdue(task) ||
      task.status === 'in-progress' ||
      (() => {
        const days = taskDaysUntil(task)
        return days !== null && days >= 0 && days <= DUE_SOON_DAYS
      })(),
  )

  return sortTasks(notable).slice(0, NOTABLE_TASK_LIMIT)
}

/** Dự án sắp bàn giao — deadline gần nhất, bỏ dự án đã đóng. */
function selectUpcomingProjects(projects) {
  const upcoming = projects.filter(
    (project) => !isClosedStatus(project.status) && project.deadline,
  )

  return sortProjects(upcoming).slice(0, UPCOMING_PROJECT_LIMIT)
}

export default function DashboardPage() {
  const { tasks, loading: tasksLoading } = useTasks()
  const { projects, loading: projectsLoading } = useProjects()
  const { profiles, loading: profilesLoading } = useUserProfiles()

  const loading = tasksLoading || projectsLoading
  const todayKey = localDateKey()

  const stats = useMemo(() => {
    const activeProjects = projects.filter((project) => project.status === 'active')
    const upcomingProjects = selectUpcomingProjects(projects)
    const tasksToday = tasks.filter(
      (task) =>
        task.status !== DONE_STATUS &&
        String(task.deadline ?? '').slice(0, 10) === todayKey,
    )
    const onlineProfiles = profiles.filter(
      (profile) =>
        profile.online === true ||
        profile.isOnline === true ||
        profile.presence === 'online' ||
        profile.status === 'online',
    )

    return [
      {
        label: 'Dự án đang chạy',
        value: String(activeProjects.length),
        hint:
          upcomingProjects.length > 0
            ? `${upcomingProjects.length} dự án sắp tới mốc bàn giao`
            : 'Không có mốc bàn giao sắp tới',
        tone: 'sky',
      },
      {
        label: 'Công việc hôm nay',
        value: String(tasksToday.length),
        hint: tasksToday.length > 0 ? 'Việc chưa hoàn thành cần xử lý hôm nay' : 'Không có việc đến hạn hôm nay',
        tone: 'indigo',
      },
      {
        label: 'Nhân viên online',
        value: profilesLoading ? '…' : String(onlineProfiles.length),
        hint:
          onlineProfiles.length > 0
            ? 'Đang có trạng thái hiện diện online'
            : 'Chưa có dữ liệu hiện diện',
        tone: 'emerald',
      },
    ]
  }, [tasks, projects, profiles, profilesLoading, todayKey])

  const notableTasks = useMemo(() => selectNotableTasks(tasks), [tasks])
  const upcomingProjects = useMemo(() => selectUpcomingProjects(projects), [projects])
  const recentActivity = useMemo(
    () => selectRecentActivity(tasks, projects),
    [tasks, projects],
  )

  return (
    <>
      <PageHeader
        icon="dashboard"
        title="Tổng quan"
        description="Chào mừng bạn trở lại — đây là bức tranh hoạt động của doanh nghiệp."
        actions={
          <>
            <Link to="/cong-viec" className="btn btn-secondary">
              <Icon name="tasks" size={16} />
              Công việc
            </Link>
            <Link to="/du-an" className="btn btn-primary">
              <Icon name="projects" size={16} />
              Dự án
            </Link>
          </>
        }
      />

      <div className="dashboard-page">
        <div className="stat-grid">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className={`stat-card stat-card-${stat.tone}`}
            >
              <span className="stat-accent" aria-hidden="true" />
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
              <p className="stat-hint">{stat.hint}</p>
            </article>
          ))}
        </div>

        <div className="dashboard-columns">
          <Card
            title="Việc cần làm"
            action={
              <Link to="/cong-viec" className="dashboard-card-link">
                Xem tất cả
              </Link>
            }
          >
            {loading ? (
              <p className="dashboard-empty muted">Đang tải công việc…</p>
            ) : notableTasks.length === 0 ? (
              <div className="dashboard-empty">
                <span className="dashboard-empty-icon" aria-hidden="true">
                  <Icon name="tasks" size={22} />
                </span>
                <p className="dashboard-empty-title">Không có việc ưu tiên</p>
                <p className="dashboard-empty-text muted">
                  Các công việc quá hạn, sắp đến hạn hoặc đang thực hiện sẽ hiển thị tại đây.
                </p>
                <Link to="/cong-viec" className="btn btn-secondary dashboard-empty-action">
                  Mở bảng công việc
                </Link>
              </div>
            ) : (
              <ul className="dashboard-list">
                {notableTasks.map((task) => {
                  const status = getStatusMeta(task.status)
                  const overdue = isOverdue(task)
                  const days = taskDaysUntil(task)
                  const dueSoon =
                    !overdue && days !== null && days >= 0 && days <= DUE_SOON_DAYS

                  return (
                    <li key={task.id}>
                      <Link to="/cong-viec" className="dashboard-list-item">
                        <span className="dashboard-list-main">
                          <span className="dashboard-list-title">{task.title}</span>
                          <span className="dashboard-list-meta">
                            <span className={`badge badge-${status.tone}`}>{status.label}</span>
                            {overdue && (
                              <span className="badge badge-danger">Quá hạn</span>
                            )}
                            {dueSoon && !overdue && (
                              <span className="badge badge-warning">Sắp đến hạn</span>
                            )}
                          </span>
                        </span>
                        <span
                          className={cx(
                            'dashboard-list-side',
                            overdue && 'dashboard-list-side-overdue',
                          )}
                        >
                          <Icon name="calendar" size={14} />
                          {taskDeadlineLabel(task)}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card
            title="Dự án sắp bàn giao"
            action={
              <Link to="/du-an" className="dashboard-card-link">
                Xem tất cả
              </Link>
            }
          >
            {loading ? (
              <p className="dashboard-empty muted">Đang tải dự án…</p>
            ) : upcomingProjects.length === 0 ? (
              <div className="dashboard-empty">
                <span className="dashboard-empty-icon" aria-hidden="true">
                  <Icon name="projects" size={22} />
                </span>
                <p className="dashboard-empty-title">Không có dự án sắp bàn giao</p>
                <p className="dashboard-empty-text muted">
                  Các dự án đang chạy có deadline gần nhất sẽ hiển thị tại đây.
                </p>
                <Link to="/du-an" className="btn btn-secondary dashboard-empty-action">
                  Mở danh sách dự án
                </Link>
              </div>
            ) : (
              <ul className="dashboard-list">
                {upcomingProjects.map((project) => {
                  const status = getProjectStatusMeta(project.status)
                  const overdue = isProjectOverdue(project)
                  const taskProgress = calculateProjectProgress(tasks, project.id)

                  return (
                    <li key={project.id}>
                      <Link to="/du-an" className="dashboard-list-item">
                        <span className="dashboard-list-main">
                          <span className="dashboard-list-title">{project.name}</span>
                          <span className="dashboard-list-meta">
                            <span className={`badge badge-${status.tone}`}>{status.label}</span>
                            <span className="dashboard-list-progress">
                              {taskProgress.percent}%
                            </span>
                            {overdue && (
                              <span className="badge badge-danger">Quá hạn</span>
                            )}
                          </span>
                        </span>
                        <span
                          className={cx(
                            'dashboard-list-side',
                            overdue && 'dashboard-list-side-overdue',
                          )}
                        >
                          <Icon name="calendar" size={14} />
                          <span>
                            {formatDate(project.deadline)}
                            <span className="dashboard-list-side-hint">
                              {projectDeadlineLabel(project)}
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          <Card
            title="Hoạt động gần đây"
            action={
              <Link to="/cong-viec" className="dashboard-card-link">
                Xem công việc
              </Link>
            }
          >
            {loading ? (
              <p className="dashboard-empty muted">Đang tải hoạt động…</p>
            ) : recentActivity.length === 0 ? (
              <div className="dashboard-empty">
                <span className="dashboard-empty-icon" aria-hidden="true">
                  <Icon name="clock" size={22} />
                </span>
                <p className="dashboard-empty-title">Chưa có hoạt động gần đây</p>
                <p className="dashboard-empty-text muted">
                  Công việc và dự án mới tạo sẽ hiển thị tại đây.
                </p>
              </div>
            ) : (
              <ul className="dashboard-list dashboard-activity-list">
                {recentActivity.map((activity) => (
                  <li key={activity.id}>
                    <Link
                      to={activity.kind === 'task' ? '/cong-viec' : '/du-an'}
                      className="dashboard-list-item dashboard-activity-item"
                    >
                      <span className="dashboard-activity-icon" aria-hidden="true">
                        <Icon name={activity.kind === 'task' ? 'tasks' : 'projects'} size={17} />
                      </span>
                      <span className="dashboard-list-main">
                        <span className="dashboard-list-title">{activity.title}</span>
                        <span className="dashboard-list-meta">
                          <span className="dashboard-activity-kind">
                            {activity.kind === 'task' ? 'Công việc mới' : 'Dự án mới'}
                          </span>
                          <span className="dashboard-activity-date">
                            {new Date(activity.createdAt).toLocaleDateString('vi-VN')}
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
