import { useEffect, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Video,
} from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { extractApiError } from '@/services/apiClient'
import { bookAppointmentRequest } from '@/services/appointmentService'
import { getDoctorSlotsRequest } from '@/services/doctorService'
import { cn } from '@/utils/cn'

function getTodayDateString() {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = String(now.getUTCMonth() + 1).padStart(2, '0')
  const day = String(now.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Interactive appointment booking panel fetching real available slots from the server,
 * preventing client-side double submission, and showing booking confirmation.
 */
export function AppointmentBooking({ doctor, onBooked }) {
  const [selectedDate, setSelectedDate] = useState(() => getTodayDateString())
  const [slots, setSlots] = useState([])
  const [isLoadingSlots, setIsLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [visitType, setVisitType] = useState('in-person')
  const [reason, setReason] = useState('')
  const [isBooking, setIsBooking] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [confirmedAppointment, setConfirmedAppointment] = useState(null)

  const doctorId = doctor?.id

  useEffect(() => {
    if (!doctorId || !selectedDate) return undefined
    let isMounted = true

    const loadSlots = async () => {
      setIsLoadingSlots(true)
      setSelectedSlot('')
      setApiError(null)
      try {
        const response = await getDoctorSlotsRequest(doctorId, selectedDate)
        if (!isMounted) return
        setSlots(response?.data?.slots || [])
      } catch (error) {
        if (!isMounted) return
        setSlots([])
        setApiError(extractApiError(error, 'Unable to load available slots.'))
      } finally {
        if (isMounted) setIsLoadingSlots(false)
      }
    }

    loadSlots()

    return () => {
      isMounted = false
    }
  }, [doctorId, selectedDate])

  const handleBook = async (event) => {
    event.preventDefault()
    if (isBooking || !selectedSlot) return

    setApiError(null)
    setIsBooking(true)

    try {
      const response = await bookAppointmentRequest({
        doctorId,
        date: selectedDate,
        startTime: selectedSlot,
        visitType,
        reason,
      })
      const created = response?.data?.appointment
      setConfirmedAppointment(created)
      setSlots((prev) => prev.filter((slot) => slot.startTime !== selectedSlot))
      setSelectedSlot('')
      setReason('')
      onBooked?.(created)
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to book this appointment. Please try again.')
      )
      // Refresh slots after a 409 conflict
      if (error?.response?.status === 409) {
        try {
          const refreshed = await getDoctorSlotsRequest(doctorId, selectedDate)
          setSlots(refreshed?.data?.slots || [])
          setSelectedSlot('')
        } catch {
          // ignore secondary refresh error
        }
      }
    } finally {
      setIsBooking(false)
    }
  }

  if (confirmedAppointment) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600 ring-1 ring-inset ring-teal-200">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-slate-900">
            Appointment Confirmed
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Your consultation with{' '}
            <span className="font-semibold text-slate-900">{doctor.name}</span> is
            scheduled.
          </p>

          <div className="mx-auto mt-5 max-w-md rounded-xl border border-teal-100 bg-teal-50/50 p-4 text-left text-sm">
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-slate-600">Date</span>
              <span className="font-semibold text-slate-900">
                {confirmedAppointment.date}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-slate-600">Time</span>
              <span className="font-semibold text-slate-900">
                {confirmedAppointment.startTime} – {confirmedAppointment.endTime} UTC
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-slate-600">Visit Type</span>
              <span className="font-semibold capitalize text-slate-900">
                {confirmedAppointment.visitType}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="text-slate-600">Status</span>
              <Badge tone="blue" className="capitalize">
                {confirmedAppointment.status}
              </Badge>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmedAppointment(null)}
            >
              Book Another Slot
            </Button>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5">
        <h3 className="text-base font-semibold text-slate-900 sm:text-lg">
          Book an Appointment
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          All appointment times are shown in UTC.
        </p>
      </div>

      {apiError && (
        <Alert
          variant="error"
          title="Booking error"
          details={apiError.details}
          className="mb-4"
        >
          {apiError.message}
        </Alert>
      )}

      <form onSubmit={handleBook} className="space-y-5">
        {/* Date Picker */}
        <div className="space-y-1.5">
          <label
            htmlFor="booking-date"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"
          >
            <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Select Date
          </label>
          <input
            id="booking-date"
            type="date"
            min={getTodayDateString()}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 sm:max-w-xs"
          />
        </div>

        {/* Available Slots */}
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Clock className="h-4 w-4 text-teal-600" aria-hidden="true" />
            Available Time Slots (UTC)
          </p>

          {isLoadingSlots ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-6 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" aria-hidden="true" />
              Loading open slots…
            </div>
          ) : slots.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500 sm:text-sm">
              No available slots on this date. Please choose another day.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {slots.map((slot) => {
                const isSelected = selectedSlot === slot.startTime
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    onClick={() => setSelectedSlot(slot.startTime)}
                    className={cn(
                      'cursor-pointer rounded-lg border px-3 py-2 text-center text-xs font-medium tabular-nums transition-all',
                      isSelected
                        ? 'border-brand-600 bg-brand-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50'
                    )}
                  >
                    {slot.startTime} – {slot.endTime}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Visit Type */}
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Video className="h-4 w-4 text-brand-600" aria-hidden="true" />
            Visit Type
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'in-person', label: 'In-person' },
              { value: 'video', label: 'Video Consultation' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setVisitType(option.value)}
                className={cn(
                  'cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
                  visitType === option.value
                    ? 'border-teal-500 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reason */}
        <div className="space-y-1.5">
          <label
            htmlFor="booking-reason"
            className="block text-sm font-medium text-slate-700"
          >
            Reason for visit <span className="text-slate-400">(optional)</span>
          </label>
          <textarea
            id="booking-reason"
            rows={2}
            maxLength={400}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Describe your symptoms or reason for visit"
            className="block w-full resize-none rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          <p className="text-xs text-slate-500">
            Avoid including sensitive personal identifiers.
          </p>
        </div>

        <Button
          type="submit"
          variant="teal"
          size="md"
          disabled={!selectedSlot || isBooking}
          className="w-full sm:w-auto"
        >
          {isBooking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Confirming Booking…
            </>
          ) : (
            'Confirm Appointment'
          )}
        </Button>
      </form>
    </Card>
  )
}
