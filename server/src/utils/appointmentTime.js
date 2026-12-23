import { SLOT_DURATIONS } from '../models/doctor.model.js'
import { ApiError } from './ApiError.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/

export const DAY_NAMES = Object.freeze([
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
])

export const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false
  }
  const [year, month, day] = dateStr.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export const isValidTimeString = (timeStr) =>
  typeof timeStr === 'string' && TIME_REGEX.test(timeStr)

export const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number)
  return hours * 60 + minutes
}

export const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

/**
 * Builds UTC Date objects for a YYYY-MM-DD + HH:MM range and returns the dayOfWeek (0-6).
 */
export const buildDateTimeRange = (dateStr, startTime, endTime) => {
  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Please provide a valid date in YYYY-MM-DD format')
  }
  if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
    throw new ApiError(400, 'Please provide valid times in HH:MM 24-hour format')
  }

  const startMin = timeToMinutes(startTime)
  const endMin = timeToMinutes(endTime)
  if (endMin <= startMin) {
    throw new ApiError(400, 'Appointment end time must be after start time')
  }

  const [year, month, day] = dateStr.split('-').map(Number)
  const startAt = new Date(Date.UTC(year, month - 1, day, Math.floor(startMin / 60), startMin % 60))
  const endAt = new Date(Date.UTC(year, month - 1, day, Math.floor(endMin / 60), endMin % 60))

  return {
    startAt,
    endAt,
    dayOfWeek: startAt.getUTCDay(),
  }
}

/**
 * Validates weekly availability windows and prevents overlapping windows on the same day.
 */
export const validateAvailabilityWindows = (availability) => {
  if (!Array.isArray(availability)) {
    throw new ApiError(400, 'Availability must be an array of schedule windows')
  }

  if (availability.length > 28) {
    throw new ApiError(400, 'Availability cannot exceed 28 schedule windows')
  }

  const normalized = availability.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new ApiError(400, `Availability window at index ${idx} must be an object`)
    }

    const dayOfWeek = Number(item.dayOfWeek)
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
      throw new ApiError(400, `Invalid dayOfWeek at index ${idx}; use 0 (Sun) to 6 (Sat)`)
    }

    const startTime = typeof item.startTime === 'string' ? item.startTime.trim() : ''
    const endTime = typeof item.endTime === 'string' ? item.endTime.trim() : ''
    if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
      throw new ApiError(400, `Times at index ${idx} must use HH:MM 24-hour format`)
    }

    const startMin = timeToMinutes(startTime)
    const endMin = timeToMinutes(endTime)
    if (endMin <= startMin) {
      throw new ApiError(
        400,
        `End time must be after start time on ${DAY_NAMES[dayOfWeek]}`
      )
    }

    const slotDurationMinutes =
      item.slotDurationMinutes === undefined ? 30 : Number(item.slotDurationMinutes)
    if (!SLOT_DURATIONS.includes(slotDurationMinutes)) {
      throw new ApiError(
        400,
        `Slot duration must be one of: ${SLOT_DURATIONS.join(', ')} minutes`
      )
    }

    if (endMin - startMin < slotDurationMinutes) {
      throw new ApiError(
        400,
        `Availability window on ${DAY_NAMES[dayOfWeek]} is shorter than the slot duration`
      )
    }

    return { dayOfWeek, startTime, endTime, slotDurationMinutes }
  })

  // Check overlapping windows on the same day
  for (let day = 0; day <= 6; day += 1) {
    const windows = normalized
      .filter((w) => w.dayOfWeek === day)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))

    for (let i = 1; i < windows.length; i += 1) {
      if (timeToMinutes(windows[i].startTime) < timeToMinutes(windows[i - 1].endTime)) {
        throw new ApiError(
          400,
          `Overlapping availability windows found on ${DAY_NAMES[day]}`
        )
      }
    }
  }

  return normalized
}

/**
 * Generates bookable future slots for a doctor on a given YYYY-MM-DD date,
 * excluding any slots that overlap active (scheduled/confirmed) appointments.
 */
export const computeAvailableSlots = ({
  availability = [],
  dateStr,
  activeAppointments = [],
  now = new Date(),
}) => {
  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Please provide a valid date in YYYY-MM-DD format')
  }

  const [year, month, day] = dateStr.split('-').map(Number)
  const dateObj = new Date(Date.UTC(year, month - 1, day))
  const dayOfWeek = dateObj.getUTCDay()

  const dayWindows = availability
    .filter((w) => w.dayOfWeek === dayOfWeek)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))

  const slots = []

  for (const window of dayWindows) {
    const winStart = timeToMinutes(window.startTime)
    const winEnd = timeToMinutes(window.endTime)
    const duration = window.slotDurationMinutes || 30

    for (let t = winStart; t + duration <= winEnd; t += duration) {
      const startTime = minutesToTime(t)
      const endTime = minutesToTime(t + duration)
      const { startAt, endAt } = buildDateTimeRange(dateStr, startTime, endTime)

      // Skip past slots
      if (startAt.getTime() <= now.getTime()) {
        continue
      }

      // Exclude overlapping active bookings
      const hasOverlap = activeAppointments.some((appt) => {
        const apptStart = new Date(appt.startAt).getTime()
        const apptEnd = new Date(appt.endAt).getTime()
        return apptStart < endAt.getTime() && apptEnd > startAt.getTime()
      })

      if (!hasOverlap) {
        slots.push({ startTime, endTime, durationMinutes: duration })
      }
    }
  }

  return slots
}
