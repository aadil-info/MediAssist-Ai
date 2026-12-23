import { useEffect, useState } from 'react'
import { CalendarX2, Loader2, Stethoscope, XCircle } from 'lucide-react'
import { AppointmentCard } from '@/components/dashboard'
import { Alert, Button, Card } from '@/components/ui'
import { extractApiError } from '@/services/apiClient'
import {
  cancelAppointmentRequest,
  listMyAppointmentsRequest,
} from '@/services/appointmentService'
import { cn } from '@/utils/cn'

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

/**
 * Displays the authenticated patient's real appointments with status filters
 * and inline-confirmed cancellation.
 */
export function MyAppointments({ onBrowseDoctors, onStatusChanged }) {
  const [appointments, setAppointments] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)
  const [confirmCancelId, setConfirmCancelId] = useState(null)

  useEffect(() => {
    let isMounted = true

    const loadAppointments = async () => {
      try {
        const response = await listMyAppointmentsRequest({
          status: statusFilter,
          page: 1,
          limit: 30,
        })
        if (!isMounted) return
        setAppointments(response?.data?.appointments || [])
        setApiError(null)
      } catch (error) {
        if (!isMounted) return
        setApiError(extractApiError(error, 'Unable to load your appointments.'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadAppointments()

    return () => {
      isMounted = false
    }
  }, [statusFilter])

  const handleCancel = async (id) => {
    setCancellingId(id)
    setApiError(null)
    try {
      const response = await cancelAppointmentRequest(id, 'Cancelled by patient')
      const updated = response?.data?.appointment
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      )
      setConfirmCancelId(null)
      onStatusChanged?.()
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to cancel this appointment.'))
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* Status filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
                isActive
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {apiError && (
        <Alert variant="error" title={apiError.message} details={apiError.details} />
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-14 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
          Loading appointments…
        </div>
      ) : appointments.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CalendarX2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No appointments found
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {statusFilter
              ? `You have no ${statusFilter} appointments.`
              : 'Browse available doctors to schedule your first consultation.'}
          </p>
          {onBrowseDoctors && (
            <div className="mt-5">
              <Button variant="primary" size="sm" onClick={onBrowseDoctors}>
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                Find Doctors
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {appointments.map((appt) => {
            const canCancel =
              appt.status === 'scheduled' || appt.status === 'confirmed'
            const isConfirming = confirmCancelId === appt.id
            const isBusy = cancellingId === appt.id

            return (
              <div key={appt.id} className="space-y-2">
                <AppointmentCard
                  doctorName={appt.doctorId?.name || 'Doctor'}
                  specialty={appt.doctorId?.specialization}
                  date={appt.date}
                  time={`${appt.startTime} – ${appt.endTime} UTC`}
                  visitType={appt.visitType === 'video' ? 'Video' : 'In-person'}
                  status={appt.status}
                />

                {canCancel && (
                  <div className="flex justify-end px-1">
                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-rose-700">
                          Cancel this appointment?
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleCancel(appt.id)}
                          className="border-rose-300 bg-rose-600 text-white hover:bg-rose-700"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            'Confirm Cancel'
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmCancelId(null)}
                        >
                          Keep
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmCancelId(appt.id)}
                        className="text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel Appointment
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
