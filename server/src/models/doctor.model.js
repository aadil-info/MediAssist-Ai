import mongoose from 'mongoose'

export const SLOT_DURATIONS = Object.freeze([15, 20, 30, 45, 60])
export const VERIFICATION_STATUSES = Object.freeze(['pending', 'verified', 'rejected'])

const availabilitySlotSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      required: [true, 'Day of week is required'],
      min: [0, 'Day of week must be between 0 (Sunday) and 6 (Saturday)'],
      max: [6, 'Day of week must be between 0 (Sunday) and 6 (Saturday)'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must use HH:MM 24-hour format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must use HH:MM 24-hour format'],
    },
    slotDurationMinutes: {
      type: Number,
      enum: {
        values: SLOT_DURATIONS,
        message: 'Slot duration must be 15, 20, 30, 45, or 60 minutes',
      },
      default: 30,
    },
  },
  { _id: false }
)

const sanitizeTransform = (_doc, ret) => {
  ret.id = ret._id
  delete ret._id
  delete ret.__v
  return ret
}

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
      minlength: [2, 'Specialization must be at least 2 characters long'],
      maxlength: [100, 'Specialization cannot exceed 100 characters'],
    },
    qualifications: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Qualifications cannot exceed 200 characters'],
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: [0, 'Experience years cannot be negative'],
      max: [70, 'Experience years cannot exceed 70'],
    },
    consultationFee: {
      type: Number,
      default: 0,
      min: [0, 'Consultation fee cannot be negative'],
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    clinicName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [150, 'Clinic name cannot exceed 150 characters'],
    },
    clinicAddress: {
      type: String,
      trim: true,
      default: '',
      maxlength: [250, 'Clinic address cannot exceed 250 characters'],
    },
    languages: {
      type: [String],
      default: ['English'],
    },
    // Always false / pending on profile creation; only an admin can verify or reject a doctor
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: {
        values: VERIFICATION_STATUSES,
        message: 'Verification status must be pending, verified, or rejected',
      },
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Rejection reason cannot exceed 400 characters'],
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    availability: {
      type: [availabilitySlotSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

doctorSchema.index({ specialization: 1, isVerified: 1 })
doctorSchema.index({ name: 1 })

const Doctor = mongoose.model('Doctor', doctorSchema)

export default Doctor
