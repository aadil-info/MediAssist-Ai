import fs from 'node:fs/promises'
import Doctor from '../models/doctor.model.js'
import User, { GENDER_VALUES, USER_ROLES } from '../models/user.model.js'
import {
  deleteStoredAvatar,
  getAvatarMimeType,
  resolveLocalAvatarPath,
  storeAvatarImage,
} from '../services/avatarStorageService.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const DOCTOR_ONLY_FIELDS = [
  'specialization',
  'qualifications',
  'experienceYears',
  'consultationFee',
  'bio',
  'clinicName',
  'clinicAddress',
  'languages',
]

const FORBIDDEN_VERIFICATION_FIELDS = [
  'isVerified',
  'verificationStatus',
  'verifiedBy',
  'verifiedAt',
  'rejectionReason',
]

const PHONE_REGEX = /^[+\d][\d\s\-()]{5,24}$/

const extractCommonUpdates = (body) => {
  const updates = {}

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters long')
    }
    if (body.name.trim().length > 100) {
      throw new ApiError(400, 'Name cannot exceed 100 characters')
    }
    updates.name = body.name.trim()
  }

  if (body.phone !== undefined) {
    if (typeof body.phone !== 'string') {
      throw new ApiError(400, 'Phone number must be a string')
    }
    const trimmed = body.phone.trim()
    if (trimmed && !PHONE_REGEX.test(trimmed)) {
      throw new ApiError(400, 'Please provide a valid phone number')
    }
    updates.phone = trimmed
  }

  if (body.age !== undefined) {
    if (body.age === null || body.age === '') {
      updates.age = null
    } else {
      const ageNum = Number(body.age)
      if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120) {
        throw new ApiError(400, 'Age must be a whole number between 0 and 120')
      }
      updates.age = ageNum
    }
  }

  if (body.gender !== undefined) {
    if (typeof body.gender !== 'string') {
      throw new ApiError(400, 'Gender must be a string')
    }
    const gender = body.gender.trim().toLowerCase()
    if (!GENDER_VALUES.includes(gender)) {
      throw new ApiError(400, 'Invalid gender value')
    }
    updates.gender = gender
  }

  if (body.address !== undefined) {
    if (typeof body.address !== 'string') {
      throw new ApiError(400, 'Address must be a string')
    }
    if (body.address.trim().length > 250) {
      throw new ApiError(400, 'Address cannot exceed 250 characters')
    }
    updates.address = body.address.trim()
  }

  return updates
}

const extractDoctorUpdates = (body) => {
  const updates = {}

  if (body.specialization !== undefined) {
    if (typeof body.specialization !== 'string' || body.specialization.trim().length < 2) {
      throw new ApiError(400, 'Specialization must be at least 2 characters long')
    }
    updates.specialization = body.specialization.trim().slice(0, 100)
  }

  if (body.qualifications !== undefined) {
    if (typeof body.qualifications !== 'string') {
      throw new ApiError(400, 'Qualifications must be a string')
    }
    updates.qualifications = body.qualifications.trim().slice(0, 200)
  }

  if (body.experienceYears !== undefined) {
    const exp = Number(body.experienceYears)
    if (!Number.isFinite(exp) || exp < 0 || exp > 70) {
      throw new ApiError(400, 'Experience years must be between 0 and 70')
    }
    updates.experienceYears = exp
  }

  if (body.consultationFee !== undefined) {
    const fee = Number(body.consultationFee)
    if (!Number.isFinite(fee) || fee < 0) {
      throw new ApiError(400, 'Consultation fee must be a non-negative number')
    }
    updates.consultationFee = fee
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string') {
      throw new ApiError(400, 'Bio must be a string')
    }
    updates.bio = body.bio.trim().slice(0, 1000)
  }

  if (body.clinicName !== undefined) {
    if (typeof body.clinicName !== 'string') {
      throw new ApiError(400, 'Clinic name must be a string')
    }
    updates.clinicName = body.clinicName.trim().slice(0, 150)
  }

  if (body.clinicAddress !== undefined) {
    if (typeof body.clinicAddress !== 'string') {
      throw new ApiError(400, 'Clinic address must be a string')
    }
    updates.clinicAddress = body.clinicAddress.trim().slice(0, 250)
  }

  if (body.languages !== undefined) {
    if (!Array.isArray(body.languages)) {
      throw new ApiError(400, 'Languages must be an array of strings')
    }
    updates.languages = body.languages
      .filter((l) => typeof l === 'string' && l.trim())
      .map((l) => l.trim().slice(0, 40))
      .slice(0, 10)
  }

  return updates
}

/**
 * GET /api/users/me
 * Returns the authenticated user's profile (plus linked Doctor profile for doctors).
 * Never returns password hashes or internal avatarKey.
 */
export const getMyProfile = asyncHandler(async (req, res) => {
  const doctorProfile =
    req.user.role === USER_ROLES.DOCTOR
      ? await Doctor.findOne({ userId: req.auth.userId })
      : null

  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
      doctorProfile: doctorProfile ? doctorProfile.toJSON() : null,
    },
  })
})

/**
 * PATCH /api/users/me
 * Updates only the authenticated user's own profile.
 * Blocks role changes, password updates, verification tampering, and cross-role field edits.
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a valid JSON object')
  }

  if (body.role !== undefined || body.password !== undefined || body.isActive !== undefined) {
    throw new ApiError(400, 'Role, password, and account status cannot be modified here')
  }

  const hasVerificationField = FORBIDDEN_VERIFICATION_FIELDS.some(
    (field) => body[field] !== undefined
  )
  if (hasVerificationField) {
    throw new ApiError(403, 'Verification status can only be modified by an administrator')
  }

  const hasDoctorOnlyField = DOCTOR_ONLY_FIELDS.some(
    (field) => body[field] !== undefined
  )
  if (hasDoctorOnlyField && req.user.role !== USER_ROLES.DOCTOR) {
    throw new ApiError(403, 'Only doctor accounts can modify professional doctor fields')
  }

  const userUpdates = extractCommonUpdates(body)
  const doctorUpdates =
    req.user.role === USER_ROLES.DOCTOR ? extractDoctorUpdates(body) : {}

  if (Object.keys(userUpdates).length === 0 && Object.keys(doctorUpdates).length === 0) {
    throw new ApiError(400, 'Provide at least one valid profile field to update')
  }

  const updatedUser =
    Object.keys(userUpdates).length > 0
      ? await User.findByIdAndUpdate(
          req.auth.userId,
          { $set: userUpdates },
          { returnDocument: 'after', runValidators: true }
        )
      : req.user

  let doctorProfile = null
  if (req.user.role === USER_ROLES.DOCTOR) {
    const syncedDoctorFields = { ...doctorUpdates }
    if (userUpdates.name) {
      syncedDoctorFields.name = userUpdates.name
    }

    if (Object.keys(syncedDoctorFields).length > 0) {
      const existingDoctor = await Doctor.findOne({ userId: req.auth.userId })
      if (existingDoctor) {
        doctorProfile = await Doctor.findOneAndUpdate(
          { userId: req.auth.userId },
          { $set: syncedDoctorFields },
          { returnDocument: 'after', runValidators: true }
        )
      } else if (syncedDoctorFields.specialization) {
        doctorProfile = await Doctor.create({
          ...syncedDoctorFields,
          userId: req.auth.userId,
          name: updatedUser.name,
          isVerified: false,
          verificationStatus: 'pending',
        })
      }
    } else {
      doctorProfile = await Doctor.findOne({ userId: req.auth.userId })
    }
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: updatedUser.toJSON(),
      doctorProfile: doctorProfile ? doctorProfile.toJSON() : null,
    },
  })
})

/**
 * POST /api/users/me/avatar
 * Validates actual image magic bytes, uploads to configured storage (local private disk or ImageKit),
 * updates user.avatarUrl/avatarKey, and cleans up the old avatar safely after commit.
 */
export const uploadMyAvatar = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Please attach an image file under the field name "avatar"')
  }

  const currentUser = await User.findById(req.auth.userId).select('+avatarKey')
  if (!currentUser) {
    throw new ApiError(404, 'User not found')
  }

  const oldAvatarKey = currentUser.avatarKey
  const stored = await storeAvatarImage(req.file.buffer)

  try {
    currentUser.avatarUrl = stored.url
    currentUser.avatarKey = stored.key
    await currentUser.save()
  } catch (error) {
    await deleteStoredAvatar(stored.key)
    throw error
  }

  // Safely delete old avatar only AFTER DB save succeeds
  if (oldAvatarKey && oldAvatarKey !== stored.key) {
    await deleteStoredAvatar(oldAvatarKey)
  }

  res.status(200).json({
    success: true,
    message: 'Profile picture updated successfully',
    data: {
      user: currentUser.toJSON(),
    },
  })
})

/**
 * DELETE /api/users/me/avatar
 * Removes avatarUrl/avatarKey from the user document and deletes the stored image file.
 */
export const deleteMyAvatar = asyncHandler(async (req, res) => {
  const currentUser = await User.findById(req.auth.userId).select('+avatarKey')
  if (!currentUser) {
    throw new ApiError(404, 'User not found')
  }

  const oldAvatarKey = currentUser.avatarKey
  currentUser.avatarUrl = ''
  currentUser.avatarKey = ''
  await currentUser.save()

  if (oldAvatarKey) {
    await deleteStoredAvatar(oldAvatarKey)
  }

  res.status(200).json({
    success: true,
    message: 'Profile picture removed successfully',
    data: {
      user: currentUser.toJSON(),
    },
  })
})

/**
 * GET /api/users/avatars/:filename
 * Serves locally stored non-medical profile avatars using strict UUID filename allowlisting
 * and path-traversal protection.
 */
export const serveAvatarFile = asyncHandler(async (req, res) => {
  const filePath = resolveLocalAvatarPath(req.params.filename)
  const mimeType = getAvatarMimeType(req.params.filename)

  let fileBuffer
  try {
    fileBuffer = await fs.readFile(filePath)
  } catch (error) {
    if (error?.code === 'ENOENT') {
      throw new ApiError(404, 'Avatar not found')
    }
    throw error
  }

  res.set('Content-Type', mimeType)
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('Cross-Origin-Resource-Policy', 'cross-origin')
  res.set('Cache-Control', 'public, max-age=300')
  res.status(200).send(fileBuffer)
})
