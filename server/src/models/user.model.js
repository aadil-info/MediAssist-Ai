import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

export const USER_ROLES = Object.freeze({
  PATIENT: 'patient',
  DOCTOR: 'doctor',
  ADMIN: 'admin',
})

export const ALL_ROLES = Object.freeze(Object.values(USER_ROLES))
export const PUBLIC_REGISTRATION_ROLES = Object.freeze([
  USER_ROLES.PATIENT,
  USER_ROLES.DOCTOR,
])

export const GENDER_VALUES = Object.freeze([
  '',
  'male',
  'female',
  'other',
  'prefer_not_to_say',
])

const SALT_ROUNDS = 12
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const sanitizeTransform = (_doc, ret) => {
  ret.id = ret._id
  delete ret._id
  delete ret.__v
  delete ret.password
  delete ret.avatarKey
  return ret
}

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ALL_ROLES,
        message: 'Role must be patient, doctor, or admin',
      },
      default: USER_ROLES.PATIENT,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
    },
    age: {
      type: Number,
      default: null,
      min: [0, 'Age cannot be negative'],
      max: [120, 'Age cannot exceed 120'],
    },
    gender: {
      type: String,
      enum: {
        values: GENDER_VALUES,
        message: 'Gender must be male, female, other, or prefer_not_to_say',
      },
      default: '',
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: [250, 'Address cannot exceed 250 characters'],
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Avatar URL cannot exceed 500 characters'],
    },
    // Internal storage key (filename or cloud fileId); never exposed in API JSON
    avatarKey: {
      type: String,
      default: '',
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

/**
 * Hashes the user password with bcryptjs whenever it is created or modified.
 * Mongoose 9 async middleware returns a promise rather than using next().
 */
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return

  const salt = await bcrypt.genSalt(SALT_ROUNDS)
  this.password = await bcrypt.hash(this.password, salt)
})

/**
 * Compares a plaintext candidate password against the stored bcrypt hash.
 *
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword
) {
  return bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model('User', userSchema)

export default User
