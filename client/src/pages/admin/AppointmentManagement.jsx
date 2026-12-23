import { useCallback, useEffect, useState } from 'react'
import { Eye, Loader2, Search, X } from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { listAdminAppointmentsRequest } from '@/services/adminService'
import { extractApiError } from '@/services/apiClient'

const STATUS_TONES = {
  scheduled: 'blue',
  confirmed: 'teal',
  completed: 'neutral',
  cancelled: 'neutral',
}

export function AppointmentManagement() {
  const [appointments, setAppointments] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [selectedAppt, setSelectedAppt] = useState(null)

  const fetchAppointments = useCallback(async (targetPage = 1) => {
    setIsLoading(true)
    setApiError(null)
    try {
      const response = await listAdminAppointmentsRequest({
        search,
        status: statusFilter,
        page: targetPage,
        limit: 15,
      })
      setAppointments(response?.data?.appointments || [])
      setPagination(response?.data?.pagination || { total: 0, totalPages: 1 })
      setPage(targetPage)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load appointments.'))
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAppointments(1)
    }, search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [search, statusFilter, fetchAppointments])

  return (
    <div className="space-y-5">
      <Alert variant="info" title="Read-only monitoring">
        Private clinical notes and medical reasons are hidden from administrative views
        to protect patient privacy.
      </Alert>

      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient or doctor…"
              className="block w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter appointments by status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-4"
          >
            <option value="">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </Card>

      {apiError && <Alert variant="error" title={apiError.message} details={apiError.details} />}

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
            Loading appointments…
          </div>
        ) : appointments.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">
            No appointments match your filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Schedule (UTC)</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">
                        {appt.patientId?.name || 'Patient'}
                      </p>
                      <p className="text-xs text-slate-500">{appt.patientId?.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {appt.doctorId?.name || 'Doctor'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {appt.doctorId?.specialization}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-slate-700">
                      <p className="font-medium">{appt.date}</p>
                      <p className="text-slate-500">
                        {appt.startTime} – {appt.endTime}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-slate-600">
                      {appt.visitType}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={STATUS_TONES[appt.status] || 'neutral'} className="capitalize">
                        {appt.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedAppt(appt)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-slate-600">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => fetchAppointments(page - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page} of {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() => fetchAppointments(page + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {selectedAppt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Appointment Metadata
              </h3>
              <button
                type="button"
                onClick={() => setSelectedAppt(null)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Patient</dt>
                <dd className="font-medium text-slate-900">
                  {selectedAppt.patientId?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Doctor</dt>
                <dd className="font-medium text-slate-900">
                  {selectedAppt.doctorId?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Date & Time</dt>
                <dd className="tabular-nums text-slate-900">
                  {selectedAppt.date} · {selectedAppt.startTime}–{selectedAppt.endTime} UTC
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Visit Type</dt>
                <dd className="capitalize text-slate-900">{selectedAppt.visitType}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <Badge
                    tone={STATUS_TONES[selectedAppt.status] || 'neutral'}
                    className="capitalize"
                  >
                    {selectedAppt.status}
                  </Badge>
                </dd>
              </div>
              {selectedAppt.status === 'cancelled' && (
                <>
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Cancelled By</dt>
                    <dd className="capitalize text-slate-900">
                      {selectedAppt.cancelledBy || '—'}
                    </dd>
                  </div>
                  {selectedAppt.cancellationReason && (
                    <div className="border-t border-slate-100 pt-2">
                      <dt className="text-xs text-slate-500">Cancellation Reason</dt>
                      <dd className="mt-1 text-xs text-slate-700">
                        {selectedAppt.cancellationReason}
                      </dd>
                    </div>
                  )}
                </>
              )}
            </dl>
          </Card>
        </div>
      )}
    </div>
  )
}
