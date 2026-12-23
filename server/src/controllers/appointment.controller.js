import mongoose from 'mongoose'
import Appointment, {
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_STATUSES,
  VISIT_TYPES,
} from '../models/appointment.model.js'
import Doctor from '../models/doctor.model.js'
import { USER_ROLES } from '../models/user.model.js'
import {
  notifyAppointmentBooked,
  notifyAppointmentCancelled,
  notifyAppointmentStatusUpdated,
} from '../services/notificationService.js'
import { ApiError } from '../utils/ApiError.js'
import {
  buildDateTimeRange,
  computeAvailableSlots,
  isValidDateString,
  isValidTimeString,
} from '../utils/appointmentTime.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateObjectId } from '../utils/validators.js'

const ALLOWED_TRANSITIONS = Object.freeze({
  scheduled: ['confirmed', 'completed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
})

const isTransactionUnsupportedError = (error) =>
  error?.code === 20 ||
  /transaction numbers are only allowed on a replica set|does not support transactions/i.test(
    error?.message || ''
  )

const createAppointmentAtomic = async (appointmentData) => {
  const overlapFilter = {
    doctorId: appointmentData.doctorId,
    status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    startAt: { $lt: appointmentData.endAt },
    endAt: { $gt: appointmentData.startAt },
  }

  const runWithoutTransaction = async () => {
    const overlapping = await Appointment.exists(overlapFilter)
    if (overlapping) {
      throw new ApiError(
        409,
        'This appointment slot is no longer available. Please select another time.'
      )
    }

    try {
      return await Appointment.create(appointmentData)
    } catch (error) {
      if (error?.code === 11000) {
        throw new ApiError(
          409,
          'This appointment slot has already been booked. Please select another time.'
        )
      }
      throw error
    }
  }

  const session = await mongoose.startSession()
  try {
    let created = null
    await session.withTransaction(async () => {
      const overlapping = await Appointment.exists(overlapFilter).session(session)
      if (overlapping) {
        throw new ApiError(
          409,
          'This appointment slot is no longer available. Please select another time.'
        )
      }

      const [doc] = await Appointment.create([appointmentData], { session })
      created = doc
    })
    return created
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }
    if (error?.code === 11000) {
      throw new ApiError(
        409,
        'This appointment slot has already been booked. Please select another time.'
      )
    }
    if (isTransactionUnsupportedError(error)) {
      return runWithoutTransaction()
    }
    throw error
  } finally {
    await session.endSession().catch(() => {})
  }
}

const parsePagination = (query) => {
  const rawPage = Number.parseInt(query.page, 10)
  const rawLimit = Number.parseInt(query.limit, 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), 50)
    : 20
  return { page, limit, skip: (page - 1) * limit }
}

/**
 * POST /api/appointments
 * Patient-only booking endpoint with server-side slot & future-time validation,
 * overlap prevention, and atomic MongoDB transaction + unique partial index protection.
 */
export const bookAppointment = asyncHandler(async (req, res) => {
  const doctorId = validateObjectId(req.body?.doctorId, 'doctor ID')
  const dateStr = typeof req.body?.date === 'string' ? req.body.date.trim() : ''
  const startTime =
    typeof req.body?.startTime === 'string' ? req.body.startTime.trim() : ''
  const visitType =
    typeof req.body?.visitType === 'string'
      ? req.body.visitType.trim().toLowerCase()
      : 'in-person'
  const reason =
    typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 400) : ''

  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Please provide a valid appointment date (YYYY-MM-DD)')
  }
  if (!isValidTimeString(startTime)) {
    throw new ApiError(400, 'Please provide a valid start time (HH:MM)')
  }
  if (!VISIT_TYPES.includes(visitType)) {
    throw new ApiError(400, 'Visit type must be either in-person or video')
  }

  const doctor = await Doctor.findById(doctorId)
  if (!doctor) {
    throw new ApiError(404, 'Doctor not found')
  }

  // Verify the requested startTime matches one of the doctor's configured availability slots
  const candidateSlots = computeAvailableSlots({
    availability: doctor.availability,
    dateStr,
    activeAppointments: [],
  })

  const matchedSlot = candidateSlots.find((slot) => slot.startTime === startTime)
  if (!matchedSlot) {
    throw new ApiError(
      400,
      'Selected time is either in the past or outside the doctor\'s available schedule'
    )
  }

  const { startAt, endAt } = buildDateTimeRange(dateStr, matchedSlot.startTime, matchedSlot.endTime)
  if (startAt.getTime() <= Date.now()) {
    throw new ApiError(400, 'Appointments cannot be booked in the past')
  }

  // Also prevent the same patient from double-booking themselves in an overlapping slot
  const patientOverlap = await Appointment.exists({
    patientId: req.auth.userId,
    status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  })
  if (patientOverlap) {
    throw new ApiError(
      409,
      'You already have another appointment scheduled during this time'
    )
  }

  const appointment = await createAppointmentAtomic({
    patientId: req.auth.userId,
    doctorId: doctor._id,
    date: dateStr,
    startTime: matchedSlot.startTime,
    endTime: matchedSlot.endTime,
    startAt,
    endAt,
    visitType,
    reason,
    status: 'scheduled',
  })

  await appointment.populate('doctorId', 'name specialization clinicName isVerified consultationFee')

  // Non-blocking booking confirmations (in-app + optional email)
  void notifyAppointmentBooked({ appointment, doctor })

  res.status(201).json({
    success: true,
    message: 'Appointment booked successfully',
    data: { appointment: appointment.toJSON() },
  })
})

/**
 * GET /api/appointments/my?status=&page=1&limit=20
 * Returns only the authenticated patient's own appointments.
 */
export const listMyAppointments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = { patientId: req.auth.userId }

  if (
    typeof req.query.status === 'string' &&
    APPOINTMENT_STATUSES.includes(req.query.status.trim())
  ) {
    filter.status = req.query.status.trim()
  }

  const [total, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      .populate('doctorId', 'name specialization clinicName clinicAddress isVerified consultationFee')
      .sort({ startAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      appointments: appointments.map((doc) => doc.toJSON()),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  })
})

/**
 * GET /api/appointments/doctor?status=&date=&page=1&limit=20
 * Returns only appointments belonging to the authenticated doctor.
 */
export const listDoctorAppointments = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.auth.userId })
  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found. Please create your profile first.')
  }

  const { page, limit, skip } = parsePagination(req.query)
  const filter = { doctorId: doctor._id }

  if (
    typeof req.query.status === 'string' &&
    APPOINTMENT_STATUSES.includes(req.query.status.trim())
  ) {
    filter.status = req.query.status.trim()
  }

  if (typeof req.query.date === 'string' && isValidDateString(req.query.date.trim())) {
    filter.date = req.query.date.trim()
  }

  const [total, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      .populate('patientId', 'name email')
      .sort({ startAt: 1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      appointments: appointments.map((doc) => doc.toJSON()),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  })
})

/**
 * GET /api/appointments/:id
 * Returns a single appointment strictly if owned by the requesting patient or doctor (or admin).
 */
export const getAppointmentById = asyncHandler(async (req, res) => {
  const appointmentId = validateObjectId(req.params.id, 'appointment ID')
  const appointment = await Appointment.findById(appointmentId)
    .populate('doctorId', 'name specialization clinicName userId isVerified')
    .populate('patientId', 'name email')

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found')
  }

  const isPatientOwner = String(appointment.patientId?._id) === req.auth.userId
  const isDoctorOwner = String(appointment.doctorId?.userId) === req.auth.userId
  const isAdmin = req.auth.role === USER_ROLES.ADMIN

  if (!isPatientOwner && !isDoctorOwner && !isAdmin) {
    throw new ApiError(404, 'Appointment not found')
  }

  res.status(200).json({
    success: true,
    data: { appointment: appointment.toJSON() },
  })
})

/**
 * PATCH /api/appointments/:id/cancel
 * Cancels an appointment owned by the authenticated patient or doctor.
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const appointmentId = validateObjectId(req.params.id, 'appointment ID')
  const appointment = await Appointment.findById(appointmentId).populate(
    'doctorId',
    'userId name specialization clinicName isVerified'
  )

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found')
  }

  const isPatientOwner = String(appointment.patientId) === req.auth.userId
  const isDoctorOwner = String(appointment.doctorId?.userId) === req.auth.userId

  if (!isPatientOwner && !isDoctorOwner) {
    throw new ApiError(404, 'Appointment not found')
  }

  if (appointment.status === 'cancelled') {
    throw new ApiError(400, 'Appointment is already cancelled')
  }
  if (appointment.status === 'completed') {
    throw new ApiError(400, 'Completed appointments cannot be cancelled')
  }

  const reason =
    typeof req.body?.reason === 'string'
      ? req.body.reason.trim().slice(0, 300)
      : ''

  appointment.status = 'cancelled'
  appointment.cancelledBy = isDoctorOwner ? 'doctor' : 'patient'
  appointment.cancellationReason = reason
  appointment.cancelledAt = new Date()
  await appointment.save()

  // Non-blocking cancellation notifications (in-app + optional email)
  void notifyAppointmentCancelled({
    appointment,
    doctor: appointment.doctorId,
    cancelledByRole: appointment.cancelledBy,
  })

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully',
    data: { appointment: appointment.toJSON() },
  })
})

/**
 * PATCH /api/appointments/:id/status
 * Doctor-only endpoint to update the status of their own appointment.
 */
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appointmentId = validateObjectId(req.params.id, 'appointment ID')
  const nextStatus =
    typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : ''

  if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
    throw new ApiError(400, `Status must be one of: ${APPOINTMENT_STATUSES.join(', ')}`)
  }

  const doctor = await Doctor.findOne({ userId: req.auth.userId })
  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found')
  }

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctorId: doctor._id,
  })

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found')
  }

  const allowedNext = ALLOWED_TRANSITIONS[appointment.status] || []
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition appointment from "${appointment.status}" to "${nextStatus}"`
    )
  }

  appointment.status = nextStatus
  if (typeof req.body?.notes === 'string') {
    appointment.notes = req.body.notes.trim().slice(0, 600)
  }

  if (nextStatus === 'cancelled') {
    appointment.cancelledBy = 'doctor'
    appointment.cancelledAt = new Date()
    if (typeof req.body?.reason === 'string') {
      appointment.cancellationReason = req.body.reason.trim().slice(0, 300)
    }
  }

  await appointment.save()
  await appointment.populate('patientId', 'name email')

  // Non-blocking status update / cancellation notifications
  if (nextStatus === 'cancelled') {
    void notifyAppointmentCancelled({
      appointment,
      doctor,
      cancelledByRole: 'doctor',
    })
  } else {
    void notifyAppointmentStatusUpdated({
      appointment,
      doctor,
      status: nextStatus,
    })
  }

  res.status(200).json({
    success: true,
    message: `Appointment status updated to ${nextStatus}`,
    data: { appointment: appointment.toJSON() },
  })
})
