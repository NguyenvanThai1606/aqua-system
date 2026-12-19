import { useMemo, useState } from 'react'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import { DONE_STATUS } from '../data/taskMeta'
import { isOverdue } from '../utils/taskUtils'
import { calculateProjectProgress } from '../utils/projectUtils'
import { getUserDepartmentIds } from '../services/userService'
import { useTasks } from '../utils/tasksContext'
import { useProjects } from '../utils/projectsContext'
import useUserProfiles from '../utils/useUserProfiles'
import useDepartments from '../utils/useDepartments'
import '../styles/reports.css'

function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function normalizeDate(value) {
  if (!value) return ''
  if (typeof value === 'string') return value.slice(0, 10)
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value.toDate === 'function') return value.toDate().toISOString().slice(0, 10)
  return ''
}

function taskDate(task) {
  return normalizeDate(task.deadline || task.createdAt)
}

function nameOf(profile, fallback = '') {
  return profile?.displayName?.trim()
    || profile?.email?.split('@')[0]
    || fallback
    || 'Chưa xác định'
}

function departmentIdsOf(profile) {
  return getUserDepartmentIds(profile)
}

function departmentNamesOf(profile, departmentsById) {
  const names = departmentIdsOf(profile)
    .map((id) => departmentsById.get(id)?.name)
    .filter(Boolean)
  return names.join(', ') || profile?.departmentName || 'Chưa phân bổ'
}

function percentage(value) {
  const numeric = Number(value)
  return `${Number.isFinite(numeric) ? Math.round(numeric) : 0}%`
}

function currency(value) {
  return `${Math.round(Number(value) || 0).toLocaleString('vi-VN')} đ`
}

export default function ReportsPage() {
  const { tasks, loading: tasksLoading } = useTasks()
  const { projects, loading: projectsLoading } = useProjects()
  const { profiles, loading: profilesLoading } = useUserProfiles()
  const { departments, loading: departmentsLoading } = useDepartments()
  const [month, setMonth] = useState(currentMonth)
  const [departmentId, setDepartmentId] = useState('all')
  const [userId, setUserId] = useState('all')

  const profilesById = useMemo(
    () => new Map(profiles.map((profile) => [profile.id, profile])),
    [profiles],
  )
  const departmentsById = useMemo(
    () => new Map(departments.map((department) => [department.id, department])),
    [departments],
  )

  const filteredTasks = useMemo(() => tasks.filter((task) => {
    if (month && taskDate(task).slice(0, 7) !== month) return false
    if (userId !== 'all' && task.assignee?.id !== userId) return false
    if (departmentId !== 'all') {
      const profile = profilesById.get(task.assignee?.id)
      if (!departmentIdsOf(profile).includes(departmentId)) return false
    }
    return true
  }), [tasks, month, userId, departmentId, profilesById])

  const summary = useMemo(() => {
    const done = filteredTasks.filter((task) => task.status === DONE_STATUS).length
    return {
      tasks: filteredTasks.length,
      done,
      inProgress: filteredTasks.filter((task) => task.status === 'in-progress').length,
      overdue: filteredTasks.filter(isOverdue).length,
    }
  }, [filteredTasks])

  const employeeRows = useMemo(() => {
    const employeeIds = new Set(
      profiles
        .filter((profile) => userId === 'all' || profile.id === userId)
        .filter((profile) => departmentId === 'all' || departmentIdsOf(profile).includes(departmentId))
        .map((profile) => profile.id),
    )
    filteredTasks.forEach((task) => {
      if (task.assignee?.id) employeeIds.add(task.assignee.id)
    })

    return [...employeeIds].map((id) => {
      const profile = profilesById.get(id)
      const assignedTasks = filteredTasks.filter((task) => task.assignee?.id === id)
      const doneTasks = assignedTasks.filter((task) => task.status === DONE_STATUS)
      const onTimeOrNotOverdue = assignedTasks.filter((task) => !isOverdue(task)).length
      return {
        id,
        name: nameOf(profile, assignedTasks.find((task) => task.assignee?.name)?.assignee?.name || id),
        departments: departmentNamesOf(profile, departmentsById),
        assigned: assignedTasks.length,
        done: doneTasks.length,
        completionRate: assignedTasks.length ? Math.round((doneTasks.length / assignedTasks.length) * 100) : 0,
        onTimeOrNotOverdue,
        laborCost: doneTasks.reduce((sum, task) => sum + (Number(task.laborCost) || 0), 0),
      }
    }).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  }, [profiles, filteredTasks, profilesById, departmentsById, userId, departmentId])

  const projectRows = useMemo(() => projects
    .filter((project) => {
      const managerId = project.manager?.id
      if (userId !== 'all' && managerId !== userId) return false
      if (departmentId !== 'all') {
        const manager = profilesById.get(managerId)
        if (!departmentIdsOf(manager).includes(departmentId)) return false
      }
      return true
    })
    .map((project) => {
      const progress = calculateProjectProgress(tasks, project.id)
      const manager = profilesById.get(project.manager?.id)
      const storedProgress = Number(project.progress)
      return {
        id: project.id,
        name: project.name || 'Chưa đặt tên',
        manager: nameOf(manager, project.manager?.name || ''),
        storedProgress: Number.isFinite(storedProgress) ? storedProgress : 0,
        actualProgress: progress.percent,
        completedTasks: progress.completed,
        totalTasks: progress.total,
      }
    }), [projects, tasks, userId, departmentId, profilesById])

  const averageProjectProgress = projectRows.length
    ? Math.round(projectRows.reduce((sum, project) => sum + project.actualProgress, 0) / projectRows.length)
    : 0
  const loading = tasksLoading || projectsLoading || profilesLoading || departmentsLoading
  const resetFilters = () => {
    setMonth(currentMonth())
    setDepartmentId('all')
    setUserId('all')
  }

  return (
    <>
      <PageHeader
        icon="reports"
        title="Đánh giá hiệu suất & KPI"
        description="Tổng hợp công việc, hiệu suất theo nhân sự và tiến độ dự án."
      />
      <div className="reports-page">
        <Card>
          <div className="reports-filters">
            <label className="field">
              <span className="field-label">Tháng</span>
              <input className="input" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Bộ phận / Team</span>
              <select className="select" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}>
                <option value="all">Tất cả bộ phận</option>
                {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Nhân sự</span>
              <select className="select" value={userId} onChange={(event) => setUserId(event.target.value)}>
                <option value="all">Tất cả nhân sự</option>
                {profiles.map((profile) => <option key={profile.id} value={profile.id}>{nameOf(profile)}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-secondary reports-reset" onClick={resetFilters}>Đặt lại</button>
          </div>
          <p className="reports-filter-note">
            Bộ lọc tháng áp dụng cho Tasks theo <code>deadline</code>; nếu chưa có hạn, dùng <code>createdAt</code>.
          </p>
        </Card>

        {loading ? <p className="reports-state muted">Đang tải dữ liệu KPI…</p> : <>
          <section className="reports-kpi-grid" aria-label="Tổng quan KPI">
            <KpiCard label="Tổng công việc" value={summary.tasks} detail={`Trong tháng ${month ? `${month.slice(5, 7)}/${month.slice(0, 4)}` : 'tất cả'}`} />
            <KpiCard label="Đã hoàn thành" value={summary.done} detail={summary.tasks ? `${Math.round(summary.done / summary.tasks * 100)}% tổng việc` : 'Chưa có công việc'} />
            <KpiCard label="Đang làm" value={summary.inProgress} detail="Trạng thái in-progress" />
            <KpiCard label="Quá hạn" value={summary.overdue} detail="Chưa hoàn thành và deadline đã qua" tone="danger" />
            <KpiCard label="Dự án" value={projectRows.length} detail="Theo người phụ trách phù hợp bộ lọc" />
            <KpiCard label="Tiến độ dự án TB" value={percentage(averageProjectProgress)} detail="Task hoàn thành / tổng task" />
          </section>

          <Card title="Hiệu suất theo nhân sự">
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead><tr><th>Nhân sự</th><th>Bộ phận / Team</th><th>Task được giao</th><th>Task hoàn thành</th><th>Tỷ lệ hoàn thành</th><th>Đúng hạn / chưa quá hạn</th><th>Labor cost của Task done</th></tr></thead>
                <tbody>{employeeRows.length ? employeeRows.map((employee) => (
                  <tr key={employee.id}>
                    <td>{employee.name}</td>
                    <td>{employee.departments}</td>
                    <td>{employee.assigned}</td>
                    <td>{employee.done}</td>
                    <td><ProgressValue value={employee.completionRate} /></td>
                    <td>{employee.onTimeOrNotOverdue}</td>
                    <td>{currency(employee.laborCost)}</td>
                  </tr>
                )) : <EmptyRow colSpan={7} message="Không có dữ liệu nhân sự phù hợp bộ lọc." />}</tbody>
              </table>
            </div>
          </Card>

          <Card title="Hiệu suất theo dự án">
            <p className="reports-section-note">
              Bộ lọc nhân sự / team xét theo người phụ trách dự án. Tiến độ thực tế dùng toàn bộ Tasks hiện tại gắn với dự án; bộ lọc tháng không tạo lịch sử tiến độ.
            </p>
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead><tr><th>Dự án</th><th>Người phụ trách</th><th>Tiến độ đã lưu</th><th>Tiến độ thực tế</th><th>Task hoàn thành / tổng</th></tr></thead>
                <tbody>{projectRows.length ? projectRows.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{project.manager}</td>
                    <td><ProgressValue value={project.storedProgress} /></td>
                    <td><ProgressValue value={project.actualProgress} /></td>
                    <td>{project.completedTasks} / {project.totalTasks}</td>
                  </tr>
                )) : <EmptyRow colSpan={5} message="Không có dự án phù hợp bộ lọc." />}</tbody>
              </table>
            </div>
          </Card>
        </>}
      </div>
    </>
  )
}

function KpiCard({ label, value, detail, tone }) {
  return (
    <article className={`reports-kpi-card${tone ? ` reports-kpi-${tone}` : ''}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  )
}

function ProgressValue({ value }) {
  const percentValue = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="reports-progress">
      <div className="reports-progress-track" aria-hidden="true"><span style={{ width: `${percentValue}%` }} /></div>
      <strong>{percentage(percentValue)}</strong>
    </div>
  )
}

function EmptyRow({ colSpan, message }) {
  return <tr><td className="reports-empty" colSpan={colSpan}>{message}</td></tr>
}
