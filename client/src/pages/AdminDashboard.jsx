import { useEffect, useState } from 'react'
import {
  Activity,
  CalendarCheck2,
  CalendarX2,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldAlert,
  Stethoscope,
  UserRound,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AdminNavbar, AdminSidebar } from '@/components/admin'
import { ConfirmLogoutModal } from '@/components/common'
import { StatCard } from '@/components/dashboard'
import { Alert, Badge, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { Analytics } from '@/pages/admin/Analytics'
import { AppointmentManagement } from '@/pages/admin/AppointmentManagement'
import { DoctorManagement } from '@/pages/admin/DoctorManagement'
import { UserManagement } from '@/pages/admin/UserManagement'
import { getAdminDashboardRequest } from '@/services/adminService'
import { extractApiError } from '@/services/apiClient'
import { ADMIN_SECTIONS } from '@/utils/adminData'
import { ROUTES } from '@/utils/constants'

function formatTimestamp(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AdminOverview() {
  const [metrics, setMetrics] = useState(null)
  const [activities, setActivities] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadOverview = async () => {
      try {
        const response = await getAdminDashboardRequest()
        if (!isMounted) return
        setMetrics(response?.data?.metrics || null)
        setActivities(response?.data?.recentActivities || [])
        setApiError(null)
      } catch (error) {
        if (!isMounted) return
        setApiError(extractApiError(error, 'Unable to load dashboard metrics.'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadOverview()
    return () => {
      isMounted = false
    }
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
        Loading platform overview…
      </div>
    )
  }

  if (apiError) {
    return <Alert variant="error" title={apiError.message} details={apiError.details} />
  }

  return (
    <div className="space-y-6">
      {/* KPI grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Users"
          value={metrics?.totalUsers ?? 0}
          icon={Users}
          accent="blue"
        />
        <StatCard
          label="Patients"
          value={metrics?.totalPatients ?? 0}
          icon={UserRound}
          accent="teal"
        />
        <StatCard
          label="Doctors"
          value={metrics?.totalDoctors ?? 0}
          icon={Stethoscope}
          accent="sky"
        />
        <StatCard
          label="Pending Verifications"
          value={metrics?.pendingDoctorVerifications ?? 0}
          helperText="Doctor profiles awaiting review"
          icon={ShieldAlert}
          accent="blue"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Appointments"
          value={metrics?.totalAppointments ?? 0}
          icon={CalendarCheck2}
          accent="blue"
        />
        <StatCard
          label="Completed Appointments"
          value={metrics?.completedAppointments ?? 0}
          icon={CheckCircle2}
          accent="teal"
        />
        <StatCard
          label="Cancelled Appointments"
          value={metrics?.cancelledAppointments ?? 0}
          icon={CalendarX2}
          accent="sky"
        />
      </div>

      {/* Recent Activities */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Platform Activities
            </h2>
            <p className="text-xs text-slate-500">
              Privacy-safe summary of recent registrations, verifications, and bookings
            </p>
          </div>
          <Activity className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>

        {activities.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-slate-500">
            No platform activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activities.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.description}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{formatTimestamp(item.timestamp)}</span>
                  <Badge tone="neutral" className="hidden sm:inline-flex">
                    {item.type.split('_')[0]}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

/**
 * Admin Dashboard & Analytics workspace strictly restricted to admin accounts.
 */
export function AdminDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  const currentNav =
    ADMIN_SECTIONS.find((item) => item.id === activeSection) || ADMIN_SECTIONS[0]

  const handleRequestLogout = () => {
    setSidebarOpen(false)
    setLogoutModalOpen(true)
  }

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false)
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'users':
        return <UserManagement />
      case 'doctors':
        return <DoctorManagement />
      case 'appointments':
        return <AppointmentManagement />
      case 'analytics':
        return <Analytics />
      default:
        return <AdminOverview />
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onLogout={handleRequestLogout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <AdminNavbar
          title={currentNav.label}
          subtitle={currentNav.subtitle}
          user={user}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={handleRequestLogout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {renderSection()}
        </main>
      </div>

      <ConfirmLogoutModal
        isOpen={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  )
}
