import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Alert, Card } from '@/components/ui'
import { getAdminAnalyticsRequest } from '@/services/adminService'
import { extractApiError } from '@/services/apiClient'
import { cn } from '@/utils/cn'

const PERIOD_OPTIONS = [
  { days: 7, label: '7 Days' },
  { days: 30, label: '30 Days' },
  { days: 90, label: '90 Days' },
]

const STATUS_COLORS = {
  scheduled: '#2563eb',
  confirmed: '#0d9488',
  completed: '#475569',
  cancelled: '#e11d48',
}

const VERIFY_COLORS = {
  verified: '#0d9488',
  pending: '#2563eb',
  rejected: '#94a3b8',
}

/**
 * Platform analytics powered strictly by MongoDB aggregation pipelines.
 */
export function Analytics() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadAnalytics = async () => {
      try {
        const response = await getAdminAnalyticsRequest({ days })
        if (!isMounted) return
        setData(response?.data || null)
        setApiError(null)
      } catch (error) {
        if (!isMounted) return
        setApiError(extractApiError(error, 'Unable to load analytics data.'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadAnalytics()
    return () => {
      isMounted = false
    }
  }, [days])

  const userTrends = data?.userRegistrationTrends || []
  const appointmentTrends = data?.appointmentTrends || []
  const doctorVerificationStats = data?.doctorVerificationStats || []
  const appointmentStatusDistribution = data?.appointmentStatusDistribution || []
  const hasAnyAppointments = appointmentStatusDistribution.some((item) => item.count > 0)
  const hasAnyDoctors = doctorVerificationStats.some((item) => item.count > 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Platform Analytics
          </h2>
          <p className="text-xs text-slate-500">
            Live metrics aggregated directly from MongoDB (no sample data).
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => {
                setIsLoading(true)
                setDays(opt.days)
              }}
              className={cn(
                'cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                days === opt.days
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {apiError && <Alert variant="error" title={apiError.message} />}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
          Aggregating analytics…
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {/* User Registration Trends */}
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              User Registration Trends ({days}d)
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Daily signups broken down by patients and doctors
            </p>
            {userTrends.length === 0 ? (
              <p className="py-16 text-center text-xs text-slate-500">
                No user registrations recorded during this period.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={userTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="patients"
                      name="Patients"
                      stroke="#2563eb"
                      fill="#dbeafe"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="doctors"
                      name="Doctors"
                      stroke="#0d9488"
                      fill="#ccfbf1"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Appointment Trends */}
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Appointment Trends ({days}d)
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Bookings created, completed, and cancelled per day
            </p>
            {appointmentTrends.length === 0 ? (
              <p className="py-16 text-center text-xs text-slate-500">
                No appointment activity recorded during this period.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={appointmentTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="completed" name="Completed" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="cancelled" name="Cancelled" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Doctor Verification Statistics */}
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Doctor Verification Statistics
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Current verification breakdown across all doctor profiles
            </p>
            {!hasAnyDoctors ? (
              <p className="py-16 text-center text-xs text-slate-500">
                No doctor profiles registered yet.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={doctorVerificationStats}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {doctorVerificationStats.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={VERIFY_COLORS[entry.status] || '#94a3b8'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Appointment Status Distribution */}
          <Card className="p-5 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Appointment Status Distribution
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              Total appointments grouped by lifecycle status
            </p>
            {!hasAnyAppointments ? (
              <p className="py-16 text-center text-xs text-slate-500">
                No appointments recorded yet.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={appointmentStatusDistribution}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {appointmentStatusDistribution.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#94a3b8'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
