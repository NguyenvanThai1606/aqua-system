import { Component, lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout'
import AuthProvider from './components/AuthProvider'
import ThemeProvider from './components/ThemeProvider'
import ToastProvider from './components/ToastProvider'
import NotificationsProvider from './components/NotificationsProvider'
import TasksProvider from './components/TasksProvider'
import ProjectsProvider from './components/ProjectsProvider'
import EventsProvider from './components/EventsProvider'
import MessagesProvider from './components/MessagesProvider'
import RequireAuth from './components/auth/RequireAuth'
import RequireAdmin from './components/auth/RequireAdmin'
import RequirePermission from './components/auth/RequirePermission'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AquariumPage = lazy(() => import('./pages/AquariumPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const NhanSuPage = lazy(() => import('./pages/NhanSuPage'))
const MessagesPage = lazy(() => import('./pages/MessagesPage'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const AttendancePage = lazy(() => import('./pages/AttendancePage'))
const TimesheetPage = lazy(() => import('./pages/TimesheetPage'))
const ReportsPage = lazy(() => import('./pages/ReportsPage'))
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))

class RouteErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('[App] Không tải được route:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="route-load-error" role="alert">
          <p>Không thể tải trang này. Vui lòng thử tải lại.</p>
          <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </main>
      )
    }

    return this.props.children
  }
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <ToastProvider>
          <NotificationsProvider>
            <TasksProvider>
              <ProjectsProvider>
                <EventsProvider>
                  <MessagesProvider>
                    <BrowserRouter>
                      <RouteErrorBoundary>
                        <Suspense fallback={<p className="muted" role="status">Đang tải trang…</p>}>
                          <Routes>
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />

                          {/* Toàn bộ khu vực bên dưới yêu cầu đăng nhập. */}
                          <Route element={<RequireAuth />}>
                            <Route element={<AppLayout />}>
                              <Route index element={<DashboardPage />} />
                              <Route path="aquarium" element={<AquariumPage />} />
                              <Route path="profile" element={<ProfilePage />} />
                              <Route path="cong-viec" element={<TasksPage />} />
                              <Route path="du-an" element={<ProjectsPage />} />
                              {/* Phase 10 — module NHÂN SỰ hợp nhất "Nhân viên" +
                                  "Cơ cấu tổ chức" cũ vào MỘT route duy nhất, chuyển
                                  chế độ xem bằng tab bên trong trang (xem
                                  NhanSuPage.jsx). KHÔNG còn route /nhan-vien hay
                                  /co-cau-to-chuc riêng. */}
                              <Route path="nhan-su" element={<NhanSuPage />} />
                              <Route path="tin-nhan" element={<MessagesPage />} />
                              <Route path="lich" element={<CalendarPage />} />
                              <Route path="cham-cong" element={<AttendancePage />} />
                              <Route element={<RequirePermission permission="timesheet.view" />}>
                                <Route path="bang-cham-cong" element={<TimesheetPage />} />
                              </Route>
                              <Route path="bao-cao-kpi" element={<ReportsPage />} />
                              <Route path="thong-bao" element={<NotificationsPage />} />
                              <Route path="cai-dat" element={<SettingsPage />} />

                              {/* Khu vực quản trị — chỉ role 'admin' mới vào được.
                                  Truy cập trực tiếp URL này khi không phải admin sẽ
                                  bị RequireAdmin redirect về Dashboard ("/"). */}
                              <Route element={<RequireAdmin />}>
                                <Route path="quan-tri/nguoi-dung" element={<AdminUsersPage />} />
                              </Route>

                              <Route path="*" element={<NotFoundPage />} />
                            </Route>
                          </Route>
                          </Routes>
                        </Suspense>
                      </RouteErrorBoundary>
                    </BrowserRouter>
                  </MessagesProvider>
                </EventsProvider>
              </ProjectsProvider>
            </TasksProvider>
          </NotificationsProvider>
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}
