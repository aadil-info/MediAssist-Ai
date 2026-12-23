import Appointment, {
  ACTIVE_APPOINTMENT_STATUSES,
} from '../models/appointment.model.js'
import Doctor from '../models/doctor.model.js'
import { ApiError } from '../utils/ApiError.js'
import {
  computeAvailableSlots,
  isValidDateString,
  validateAvailabilityWindows,
} from '../utils/appointmentTime.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateObjectId } from '../utils/validators.js'

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const pickProfileFields = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  const allowed = {}

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters long')
    }
    allowed.name = body.name.trim()
  }

  if (body.specialization !== undefined) {
    if (
      typeof body.specialization !== 'string' ||
      body.specialization.trim().length < 2
    ) {
      throw new ApiError(400, 'Specialization must be at least 2 characters long')
    }
    allowed.specialization = body.specialization.trim()
  }

  if (body.qualifications !== undefined) {
    if (typeof body.qualifications !== 'string') {
      throw new ApiError(400, 'Qualifications must be a string')
    }
    allowed.qualifications = body.qualifications.trim()
  }

  if (body.experienceYears !== undefined) {
    const num = Number(body.experienceYears)
    if (!Number.isFinite(num) || num < 0 || num > 70) {
      throw new ApiError(400, 'Experience years must be between 0 and 70')
    }
    allowed.experienceYears = num
  }

  if (body.consultationFee !== undefined) {
    const num = Number(body.consultationFee)
    if (!Number.isFinite(num) || num < 0) {
      throw new ApiError(400, 'Consultation fee must be a non-negative number')
    }
    allowed.consultationFee = num
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string') {
      throw new ApiError(400, 'Bio must be a string')
    }
    allowed.bio = body.bio.trim()
  }

  if (body.clinicName !== undefined) {
    if (typeof body.clinicName !== 'string') {
      throw new ApiError(400, 'Clinic name must be a string')
    }
    allowed.clinicName = body.clinicName.trim()
  }

  if (body.clinicAddress !== undefined) {
    if (typeof body.clinicAddress !== 'string') {
      throw new ApiError(400, 'Clinic address must be a string')
    }
    allowed.clinicAddress = body.clinicAddress.trim()
  }

  if (body.languages !== undefined) {
    if (!Array.isArray(body.languages)) {
      throw new ApiError(400, 'Languages must be an array of strings')
    }
    allowed.languages = body.languages
      .filter((lang) => typeof lang === 'string' && lang.trim())
      .map((lang) => lang.trim())
      .slice(0, 10)
  }

  // Never allow doctors to self-verify through profile creation/updates
  return allowed
}

/**
 * GET /api/doctors?search=&specialization=&verified=&page=1&limit=12
 * Searches and filters doctors with pagination. Never exposes unverified doctors as verified.
 */
export const listDoctors = asyncHandler(async (req, res) => {
  const rawPage = Number.parseInt(req.query.page, 10)
  const rawLimit = Number.parseInt(req.query.limit, 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), 50)
    : 12
  const skip = (page - 1) * limit

  const filter = {}

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i')
    filter.$or = [{ name: safeRegex }, { specialization: safeRegex }]
  }

  if (typeof req.query.specialization === 'string' && req.query.specialization.trim()) {
    filter.specialization = new RegExp(
      `^${escapeRegex(req.query.specialization.trim().slice(0, 100))}$`,
      'i'
    )
  }

  if (req.query.verified === 'true') {
    filter.isVerified = true
  } else if (req.query.verified === 'false') {
    filter.isVerified = false
  }

  const [total, doctors] = await Promise.all([
    Doctor.countDocuments(filter),
    Doctor.find(filter)
      .sort({ isVerified: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      doctors: doctors.map((doc) => doc.toJSON()),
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
 * GET /api/doctors/specializations
 * Returns distinct specializations currently present in MongoDB.
 */
export const listSpecializations = asyncHandler(async (_req, res) => {
  const specializations = await Doctor.distinct('specialization')
  specializations.sort((a, b) => a.localeCompare(b))

  res.status(200).json({
    success: true,
    data: { specializations },
  })
})

/**
 * GET /api/doctors/:id
 * Returns a single doctor profile.
 */
export const getDoctorById = asyncHandler(async (req, res) => {
  const doctorId = validateObjectId(req.params.id, 'doctor ID')
  const doctor = await Doctor.findById(doctorId)

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found')
  }

  res.status(200).json({
    success: true,
    data: { doctor: doctor.toJSON() },
  })
})

/**
 * GET /api/doctors/:id/slots?date=YYYY-MM-DD
 * Computes real bookable future slots for the given date minus active bookings.
 */
export const getDoctorAvailableSlots = asyncHandler(async (req, res) => {
  const doctorId = validateObjectId(req.params.id, 'doctor ID')
  const dateStr = typeof req.query.date === 'string' ? req.query.date.trim() : ''

  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Query parameter "date" must be a valid YYYY-MM-DD date')
  }

  const doctor = await Doctor.findById(doctorId)
  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found')
  }

  const activeAppointments = await Appointment.find({
    doctorId: doctor._id,
    date: dateStr,
    status: { $in: ACTIVE_APPOINTMENT_STATUSES },
  }).select('startAt endAt')

  const slots = computeAvailableSlots({
    availability: doctor.availability,
    dateStr,
    activeAppointments,
  })

  res.status(200).json({
    success: true,
    data: {
      doctorId: doctor.id,
      date: dateStr,
      slots,
    },
  })
})

/**
 * GET /api/doctors/me/profile
 * Fetches the authenticated doctor's own profile.
 */
export const getMyDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.auth.userId })

  res.status(200).json({
    success: true,
    data: {
      doctor: doctor ? doctor.toJSON() : null,
    },
  })
})

/**
 * POST /api/doctors/profile
 * Creates a doctor profile for the authenticated doctor user. Always starts unverified.
 */
export const createDoctorProfile = asyncHandler(async (req, res) => {
  const existing = await Doctor.exists({ userId: req.auth.userId })
  if (existing) {
    throw new ApiError(409, 'Doctor profile already exists for this account')
  }

  const fields = pickProfileFields(req.body)
  if (!fields.specialization) {
    throw new ApiError(400, 'Specialization is required')
  }

  const availability =
    req.body.availability !== undefined
      ? validateAvailabilityWindows(req.body.availability)
      : []

  const doctor = await Doctor.create({
    ...fields,
    name: fields.name || req.user.name,
    userId: req.auth.userId,
    availability,
    isVerified: false,
    verifiedBy: null,
    verifiedAt: null,
  })

  res.status(201).json({
    success: true,
    message: 'Doctor profile created successfully (pending admin verification)',
    data: { doctor: doctor.toJSON() },
  })
})

/**
 * PATCH /api/doctors/profile
 * Updates the authenticated doctor's own profile (cannot change verification status).
 */
export const updateDoctorProfile = asyncHandler(async (req, res) => {
  const fields = pickProfileFields(req.body)

  if (Object.keys(fields).length === 0) {
    throw new ApiError(400, 'Provide at least one valid profile field to update')
  }

  const doctor = await Doctor.findOneAndUpdate(
    { userId: req.auth.userId },
    { $set: fields },
    { returnDocument: 'after', runValidators: true }
  )

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found. Please create your profile first.')
  }

  res.status(200).json({
    success: true,
    message: 'Doctor profile updated successfully',
    data: { doctor: doctor.toJSON() },
  })
})

/**
 * PUT /api/doctors/availability
 * Replaces weekly availability windows for the authenticated doctor after overlap validation.
 */
export const updateDoctorAvailability = asyncHandler(async (req, res) => {
  const availability = validateAvailabilityWindows(req.body?.availability)

  const doctor = await Doctor.findOneAndUpdate(
    { userId: req.auth.userId },
    { $set: { availability } },
    { returnDocument: 'after', runValidators: true }
  )

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found. Please create your profile first.')
  }

  res.status(200).json({
    success: true,
    message: 'Availability schedule updated successfully',
    data: { doctor: doctor.toJSON() },
  })
})

/**
 * PATCH /api/doctors/:id/verify
 * Admin-only endpoint to verify or unverify a doctor profile.
 */
export const verifyDoctor = asyncHandler(async (req, res) => {
  const doctorId = validateObjectId(req.params.id, 'doctor ID')
  if (typeof req.body?.isVerified !== 'boolean') {
    throw new ApiError(400, 'Field "isVerified" must be a boolean')
  }

  const update = req.body.isVerified
    ? {
        isVerified: true,
        verifiedBy: req.auth.userId,
        verifiedAt: new Date(),
      }
    : {
        isVerified: false,
        verifiedBy: null,
        verifiedAt: null,
      }

  const doctor = await Doctor.findByIdAndUpdate(
    doctorId,
    { $set: update },
    { returnDocument: 'after' }
  )

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found')
  }

  res.status(200).json({
    success: true,
    message: req.body.isVerified
      ? 'Doctor profile verified successfully'
      : 'Doctor verification removed',
    data: { doctor: doctor.toJSON() },
  })
})
