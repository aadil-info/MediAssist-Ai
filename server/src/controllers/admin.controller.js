import Appointment, { APPOINTMENT_STATUSES } from '../models/appointment.model.js'
import Doctor, { VERIFICATION_STATUSES } from '../models/doctor.model.js'
import User, { ALL_ROLES, USER_ROLES } from '../models/user.model.js'
import { createInAppNotification } from '../services/notificationService.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateObjectId } from '../utils/validators.js'

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const parsePagination = (query = {}) => {
  const rawPage = Number.parseInt(query.page, 10)
  const rawLimit = Number.parseInt(query.limit, 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), 50)
    : 20
  return { page, limit, skip: (page - 1) * limit }
}

const resolveDoctorVerificationStatus = (doc) => {
  if (doc.verificationStatus) return doc.verificationStatus
  return doc.isVerified ? 'verified' : 'pending'
}

/**
 * GET /api/admin/dashboard
 * Returns real-time platform KPI counts and privacy-safe recent activities.
 */
export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalPatients,
    totalDoctors,
    pendingDoctorVerifications,
    totalAppointments,
    completedAppointments,
    cancelledAppointments,
    recentUsers,
    recentDoctors,
    recentAppointments,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: USER_ROLES.PATIENT }),
    User.countDocuments({ role: USER_ROLES.DOCTOR }),
    Doctor.countDocuments({
      $or: [
        { verificationStatus: 'pending' },
        { verificationStatus: { $exists: false }, isVerified: false },
      ],
    }),
    Appointment.countDocuments({}),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.countDocuments({ status: 'cancelled' }),
    User.find({})
      .select('name role createdAt')
      .sort({ createdAt: -1 })
      .limit(5),
    Doctor.find({})
      .select('name specialization isVerified verificationStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(5),
    Appointment.find({})
      .select('date startTime status visitType createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(5),
  ])

  // Privacy-safe activity feed: no passwords, emails, or clinical notes
  const activities = [
    ...recentUsers.map((u) => ({
      id: `user-${u._id}`,
      type: 'user_registered',
      title: `New ${u.role} registered`,
      description: u.name,
      timestamp: u.createdAt,
    })),
    ...recentDoctors.map((d) => ({
      id: `doctor-${d._id}`,
      type: d.isVerified ? 'doctor_verified' : 'doctor_pending',
      title: d.isVerified
        ? 'Doctor profile verified'
        : 'Doctor application submitted',
      description: `${d.name} (${d.specialization})`,
      timestamp: d.createdAt,
    })),
    ...recentAppointments.map((a) => ({
      id: `appt-${a._id}`,
      type: `appointment_${a.status}`,
      title: `Appointment ${a.status}`,
      description: `${a.date} at ${a.startTime} UTC (${a.visitType})`,
      timestamp: a.updatedAt || a.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12)

  res.status(200).json({
    success: true,
    data: {
      metrics: {
        totalUsers,
        totalPatients,
        totalDoctors,
        pendingDoctorVerifications,
        totalAppointments,
        completedAppointments,
        cancelledAppointments,
      },
      recentActivities: activities,
    },
  })
})

/**
 * GET /api/admin/users?search=&role=&isActive=&page=1&limit=20
 * Lists registered users with search, role/status filters, and pagination.
 * Never returns password hashes.
 */
export const listAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i')
    filter.$or = [{ name: safeRegex }, { email: safeRegex }]
  }

  if (typeof req.query.role === 'string' && ALL_ROLES.includes(req.query.role.trim())) {
    filter.role = req.query.role.trim()
  }

  if (req.query.isActive === 'true') {
    filter.isActive = true
  } else if (req.query.isActive === 'false') {
    filter.isActive = false
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .select('name email role isActive createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      users: users.map((u) => u.toJSON()),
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
 * PATCH /api/admin/users/:id/status
 * Activates or deactivates a user account.
 * Prevents admins from deactivating themselves and never permits role changes here.
 */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const targetUserId = validateObjectId(req.params.id, 'user ID')

  if (typeof req.body?.isActive !== 'boolean') {
    throw new ApiError(400, 'Field "isActive" must be a boolean')
  }

  if (req.body.role !== undefined) {
    throw new ApiError(400, 'Role changes are not permitted through this endpoint')
  }

  // Prevent admins from accidentally locking themselves out
  if (targetUserId === req.auth.userId && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account')
  }

  const updated = await User.findByIdAndUpdate(
    targetUserId,
    { $set: { isActive: req.body.isActive } },
    { returnDocument: 'after' }
  ).select('name email role isActive createdAt updatedAt')

  if (!updated) {
    throw new ApiError(404, 'User not found')
  }

  res.status(200).json({
    success: true,
    message: updated.isActive
      ? 'User account activated successfully'
      : 'User account deactivated successfully',
    data: {
      user: updated.toJSON(),
    },
  })
})

/**
 * GET /api/admin/doctors?search=&status=&page=1&limit=20
 * Lists all doctors with profile details, verification status, and linked user account status.
 */
export const listAllDoctors = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i')
    filter.$or = [{ name: safeRegex }, { specialization: safeRegex }]
  }

  const rawStatus =
    typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : ''
  if (rawStatus === 'verified') {
    filter.isVerified = true
  } else if (rawStatus === 'rejected') {
    filter.verificationStatus = 'rejected'
  } else if (rawStatus === 'pending') {
    filter.$and = [
      {
        $or: [
          { verificationStatus: 'pending' },
          { verificationStatus: { $exists: false }, isVerified: false },
        ],
      },
    ]
  }

  const [total, doctors] = await Promise.all([
    Doctor.countDocuments(filter),
    Doctor.find(filter)
      .populate('userId', 'name email isActive createdAt')
      .sort({ isVerified: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      doctors: doctors.map((doc) => {
        const json = doc.toJSON()
        return {
          ...json,
          verificationStatus: resolveDoctorVerificationStatus(doc),
        }
      }),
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
 * PATCH /api/admin/doctors/:id/verification
 * Admin-only endpoint to verify, reject (with reason), or reset a doctor application to pending.
 */
export const updateDoctorVerification = asyncHandler(async (req, res) => {
  const doctorId = validateObjectId(req.params.id, 'doctor ID')

  let status =
    typeof req.body?.status === 'string'
      ? req.body.status.trim().toLowerCase()
      : ''

  if (!status && typeof req.body?.isVerified === 'boolean') {
    status = req.body.isVerified ? 'verified' : 'pending'
  }

  if (!VERIFICATION_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Verification status must be one of: ${VERIFICATION_STATUSES.join(', ')}`
    )
  }

  const rejectionReason =
    typeof req.body?.rejectionReason === 'string'
      ? req.body.rejectionReason.trim().slice(0, 400)
      : ''

  if (status === 'rejected' && !rejectionReason) {
    throw new ApiError(400, 'Please provide a rejection reason when rejecting a doctor')
  }

  const update =
    status === 'verified'
      ? {
          isVerified: true,
          verificationStatus: 'verified',
          rejectionReason: '',
          verifiedBy: req.auth.userId,
          verifiedAt: new Date(),
        }
      : status === 'rejected'
        ? {
            isVerified: false,
            verificationStatus: 'rejected',
            rejectionReason,
            verifiedBy: req.auth.userId,
            verifiedAt: null,
          }
        : {
            isVerified: false,
            verificationStatus: 'pending',
            rejectionReason: '',
            verifiedBy: null,
            verifiedAt: null,
          }

  const doctor = await Doctor.findByIdAndUpdate(
    doctorId,
    { $set: update },
    { returnDocument: 'after', runValidators: true }
  ).populate('userId', 'name email isActive')

  if (!doctor) {
    throw new ApiError(404, 'Doctor profile not found')
  }

  // Non-blocking in-app notification to the doctor
  if (doctor.userId?._id) {
    const title =
      status === 'verified'
        ? 'Doctor Profile Verified'
        : status === 'rejected'
          ? 'Doctor Verification Update'
          : 'Doctor Verification Reset'

    const message =
      status === 'verified'
        ? 'Your doctor profile has been verified by an administrator and now displays the Verified badge.'
        : status === 'rejected'
          ? `Your verification request was declined. Reason: ${rejectionReason}`
          : 'Your doctor profile verification status has been reset to pending review.'

    void createInAppNotification({
      userId: doctor.userId._id,
      title,
      message,
      type: 'system',
    })
  }

  res.status(200).json({
    success: true,
    message: `Doctor verification status updated to ${status}`,
    data: {
      doctor: doctor.toJSON(),
    },
  })
})

/**
 * GET /api/admin/appointments?status=&search=&page=1&limit=20
 * Read-only administrative appointment monitoring with patient/doctor search.
 * Omits sensitive medical notes/reasons to follow least-privilege privacy.
 */
export const listAllAppointments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}

  if (
    typeof req.query.status === 'string' &&
    APPOINTMENT_STATUSES.includes(req.query.status.trim())
  ) {
    filter.status = req.query.status.trim()
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 100)), 'i')
    const [matchedPatients, matchedDoctors] = await Promise.all([
      User.find({ role: USER_ROLES.PATIENT, $or: [{ name: safeRegex }, { email: safeRegex }] })
        .select('_id')
        .lean(),
      Doctor.find({ $or: [{ name: safeRegex }, { specialization: safeRegex }] })
        .select('_id')
        .lean(),
    ])

    filter.$or = [
      { patientId: { $in: matchedPatients.map((p) => p._id) } },
      { doctorId: { $in: matchedDoctors.map((d) => d._id) } },
    ]
  }

  const [total, appointments] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter)
      // Exclude private clinical reason and notes from admin listing
      .select('patientId doctorId date startTime endTime visitType status cancelledBy cancellationReason createdAt updatedAt')
      .populate('patientId', 'name email isActive')
      .populate('doctorId', 'name specialization isVerified verificationStatus clinicName')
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
 * GET /api/admin/analytics?days=30
 * Computes real platform analytics strictly via MongoDB aggregation pipelines.
 */
export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const rawDays = Number.parseInt(req.query.days, 10)
  const periodDays = Number.isFinite(rawDays)
    ? Math.min(Math.max(rawDays, 7), 180)
    : 30

  const sinceDate = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000)

  const [
    userTrendsRaw,
    appointmentTrendsRaw,
    doctorVerificationRaw,
    appointmentStatusRaw,
  ] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: 1 },
          patients: { $sum: { $cond: [{ $eq: ['$role', 'patient'] }, 1, 0] } },
          doctors: { $sum: { $cond: [{ $eq: ['$role', 'doctor'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', total: 1, patients: 1, doctors: 1 } },
    ]),
    Appointment.aggregate([
      { $match: { createdAt: { $gte: sinceDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', total: 1, completed: 1, cancelled: 1 } },
    ]),
    Doctor.aggregate([
      {
        $group: {
          _id: {
            $ifNull: [
              '$verificationStatus',
              { $cond: ['$isVerified', 'verified', 'pending'] },
            ],
          },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Appointment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
  ])

  // Ensure every canonical bucket is represented cleanly with real DB counts (0 if absent)
  const verificationMap = new Map(
    doctorVerificationRaw.map((item) => [item.status, item.count])
  )
  const doctorVerificationStats = VERIFICATION_STATUSES.map((status) => ({
    status,
    count: verificationMap.get(status) || 0,
  }))

  const statusMap = new Map(
    appointmentStatusRaw.map((item) => [item.status, item.count])
  )
  const appointmentStatusDistribution = APPOINTMENT_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) || 0,
  }))

  res.status(200).json({
    success: true,
    data: {
      periodDays,
      userRegistrationTrends: userTrendsRaw,
      appointmentTrends: appointmentTrendsRaw,
      doctorVerificationStats,
      appointmentStatusDistribution,
    },
  })
})
