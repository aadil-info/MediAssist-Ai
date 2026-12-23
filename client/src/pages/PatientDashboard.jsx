import { useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck2,
  CalendarClock,
  CalendarX2,
  Clock,
  FileText,
  Mail,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  AppointmentCard,
  DashboardNavbar,
  Sidebar,
  StatCard,
} from '@/components/dashboard'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { AIHealthAssistant } from '@/pages/AIHealthAssistant'
import { FindDoctors } from '@/pages/FindDoctors'
import { MedicalReports } from '@/pages/MedicalReports'
import { MyAppointments } from '@/pages/MyAppointments'
import { listMyAppointmentsRequest } from '@/services/appointmentService'
import { listReportsRequest } from '@/services/reportService'
import { ROUTES } from '@/utils/constants'
import {
  DASHBOARD_SECTIONS,
  getInitials,
  SIDEBAR_NAV_ITEMS,
} from '@/utils/dashboardData'

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-xs ring-1 ring-inset ring-slate-200/80">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function OverviewView({ user, onNavigateSection, overviewRefreshKey }) {
  const [appointments, setAppointments] = useState([])
  const [totalAppointments, setTotalAppointments] = useState(0)
  const [medicalReportsCount, setMedicalReportsCount] = useState(0)

  useEffect(() => {
    let isMounted = true

    const loadOverviewData = async () => {
      const [apptResult, reportResult] = await Promise.allSettled([
        listMyAppointmentsRequest({ page: 1, limit: 20 }),
        listReportsRequest({ page: 1, limit: 1 }),
      ])

      if (!isMounted) return

      if (apptResult.status === 'fulfilled') {
        const list = apptResult.value?.data?.appointments || []
        const total = apptResult.value?.data?.pagination?.total ?? list.length
        setAppointments(list)
        setTotalAppointments(total)
      }

      if (reportResult.status === 'fulfilled') {
        setMedicalReportsCount(reportResult.value?.data?.pagination?.total ?? 0)
      }
    }

    loadOverviewData()

    return () => {
      isMounted = false
    }
  }, [overviewRefreshKey])

  const upcomingAppointments = appointments.filter(
    (appt) => appt.status === 'scheduled' || appt.status === 'confirmed'
  )
  const recentActivities = []

  return (
    <div className="space-y-6">
      {/* Personalized welcome banner */}
      <Card className="relative overflow-hidden border-slate-200/80 bg-white p-6 sm:p-8">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(ellipse_at_right,rgba(20,184,166,0.10),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Badge tone="teal">Patient Portal</Badge>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {user?.name || 'Patient'}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
              Here is an overview of your appointments, medical reports, and care
              tools inside MediAssist AI.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigateSection(DASHBOARD_SECTIONS.DOCTORS)}
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              Find Doctors
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateSection(DASHBOARD_SECTIONS.ASSISTANT)}
            >
              <Bot className="h-4 w-4 text-teal-600" aria-hidden="true" />
              AI Assistant
            </Button>
          </div>
        </div>
      </Card>

      {/* Summary metric cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Appointments"
          value={totalAppointments}
          helperText={totalAppointments === 0 ? 'No consultations recorded yet' : 'Across all statuses'}
          icon={CalendarCheck2}
          accent="blue"
        />
        <StatCard
          label="Upcoming Appointments"
          value={upcomingAppointments.length}
          helperText={upcomingAppointments.length === 0 ? 'No scheduled visits found' : 'Scheduled or confirmed'}
          icon={CalendarClock}
          accent="teal"
        />
        <StatCard
          label="Medical Reports"
          value={medicalReportsCount}
          helperText={medicalReportsCount === 0 ? 'No reports available yet' : 'Stored privately'}
          icon={FileText}
          accent="sky"
          className="sm:col-span-2 lg:col-span-1"
        />
      </div>

      {/* Upcoming appointments & AI Assistant promo */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="p-6 xl:col-span-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Appointments
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Your next scheduled consultations
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateSection(DASHBOARD_SECTIONS.APPOINTMENTS)}
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>

          {upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.slice(0, 3).map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  doctorName={appointment.doctorId?.name || 'Doctor'}
                  specialty={appointment.doctorId?.specialization}
                  date={appointment.date}
                  time={`${appointment.startTime} – ${appointment.endTime} UTC`}
                  visitType={appointment.visitType === 'video' ? 'Video' : 'In-person'}
                  status={appointment.status}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CalendarX2}
              title="No upcoming appointments"
              description="When you book a visit with a clinician, your appointment details and reminders will appear right here."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigateSection(DASHBOARD_SECTIONS.DOCTORS)}
                >
                  <Stethoscope className="h-4 w-4" aria-hidden="true" />
                  Browse Doctors
                </Button>
              }
            />
          )}
        </Card>

        {/* AI Assistant promotional card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-teal-600 p-6 text-white shadow-[var(--shadow-card)] sm:p-7 xl:col-span-5">
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white ring-1 ring-inset ring-white/25">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI-Powered Care Prep
            </span>
            <h2 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">
              Meet your AI Health Assistant
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-blue-50">
              Ask general health education questions in English or Hindi,
              organize your symptoms, and prepare questions before your next
              doctor visit.
            </p>
            <ul className="mt-5 space-y-2 text-xs text-blue-50 sm:text-sm">
              <li className="flex items-center gap-2">
                <Bot className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
                Guided pre-visit intake checklists
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-teal-200" aria-hidden="true" />
                Designed to support licensed clinicians
              </li>
            </ul>
          </div>

          <div className="relative mt-6">
            <Button
              variant="outline"
              size="md"
              onClick={() => onNavigateSection(DASHBOARD_SECTIONS.ASSISTANT)}
              className="w-full border-white bg-white text-brand-700 hover:bg-teal-50 sm:w-auto"
            >
              Open AI Assistant
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <Card className="p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recent Activity
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest updates across your consultations and records
            </p>
          </div>
          <Activity className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </div>

        {recentActivities.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {recentActivities.map((item) => (
              <li key={item.id} className="py-3 text-sm text-slate-700">
                {item.description}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Clock}
            title="No recent activity yet"
            description="Appointment bookings, uploaded medical reports, and AI assistant summaries will be logged here as you use MediAssist AI."
          />
        )}
      </Card>
    </div>
  )
}

function ProfileView({ user }) {
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 text-xl font-bold text-white shadow-xs">
            {getInitials(user?.name)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                {user?.name || 'Patient'}
              </h2>
              <Badge tone="teal" className="capitalize">
                {user?.role || 'patient'}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
              Full Name
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {user?.name || '—'}
            </dd>
          </div>

          <div>
            <dt className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Email Address
            </dt>
            <dd className="mt-1 truncate text-sm font-semibold text-slate-900">
              {user?.email || '—'}
            </dd>
          </div>

          <div>
            <dt className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Account Status
            </dt>
            <dd className="mt-1">
              <Badge tone={user?.isActive === false ? 'neutral' : 'teal'}>
                {user?.isActive === false ? 'Inactive' : 'Active'}
              </Badge>
            </dd>
          </div>

          {joinedDate && (
            <div>
              <dt className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Member Since
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {joinedDate}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      <Alert variant="info" title="Privacy Notice">
        Account information is loaded directly from your authenticated session.
        Sensitive medical information is never stored in browser storage.
      </Alert>
    </div>
  )
}

const SECTION_EMPTY_STATES = {}

/**
 * Full Patient Dashboard protected to authenticated patient accounts.
 * Reads patient profile directly from AuthContext without hardcoding real data.
 */
export function PatientDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [activeSection, setActiveSection] = useState(DASHBOARD_SECTIONS.OVERVIEW)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [overviewRefreshKey, setOverviewRefreshKey] = useState(0)

  const refreshOverview = () => setOverviewRefreshKey((k) => k + 1)

  const currentNav =
    SIDEBAR_NAV_ITEMS.find((item) => item.id === activeSection) ||
    SIDEBAR_NAV_ITEMS[0]

  const handleLogout = () => {
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  const renderSection = () => {
    if (activeSection === DASHBOARD_SECTIONS.OVERVIEW) {
      return (
        <OverviewView
          user={user}
          onNavigateSection={setActiveSection}
          overviewRefreshKey={overviewRefreshKey}
        />
      )
    }

    if (activeSection === DASHBOARD_SECTIONS.ASSISTANT) {
      return <AIHealthAssistant />
    }

    if (activeSection === DASHBOARD_SECTIONS.DOCTORS) {
      return <FindDoctors onAppointmentBooked={refreshOverview} />
    }

    if (activeSection === DASHBOARD_SECTIONS.APPOINTMENTS) {
      return (
        <MyAppointments
          onBrowseDoctors={() => setActiveSection(DASHBOARD_SECTIONS.DOCTORS)}
          onStatusChanged={refreshOverview}
        />
      )
    }

    if (activeSection === DASHBOARD_SECTIONS.RECORDS) {
      return <MedicalReports />
    }

    if (activeSection === DASHBOARD_SECTIONS.PROFILE) {
      return <ProfileView user={user} />
    }

    const emptyConfig = SECTION_EMPTY_STATES[activeSection]
    if (emptyConfig) {
      return (
        <Card className="p-6 sm:p-10">
          <div className="mb-4 flex justify-center">
            <Badge tone="sky">{emptyConfig.badge}</Badge>
          </div>
          <EmptyState
            icon={emptyConfig.icon}
            title={emptyConfig.title}
            description={emptyConfig.description}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection(DASHBOARD_SECTIONS.OVERVIEW)}
              >
                Back to Overview
              </Button>
            }
          />
        </Card>
      )
    }

    return null
  }

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <DashboardNavbar
          title={currentNav.label}
          subtitle={currentNav.subtitle}
          user={user}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {renderSection()}
        </main>
      </div>
    </div>
  )
}
