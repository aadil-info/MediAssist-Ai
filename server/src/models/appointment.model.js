import mongoose from 'mongoose'

export const APPOINTMENT_STATUSES = Object.freeze([
  'scheduled',
  'confirmed',
  'completed',
  'cancelled',
])

export const ACTIVE_APPOINTMENT_STATUSES = Object.freeze([
  'scheduled',
  'confirmed',
])

export const VISIT_TYPES = Object.freeze(['in-person', 'video'])

const sanitizeTransform = (_doc, ret) => {
  ret.id = ret._id
  delete ret._id
  delete ret.__v
  return ret
}

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
      index: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required'],
      index: true,
    },
    date: {
      type: String,
      required: [true, 'Appointment date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must use HH:MM format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must use HH:MM format'],
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
    },
    visitType: {
      type: String,
      enum: {
        values: VISIT_TYPES,
        message: 'Visit type must be in-person or video',
      },
      default: 'in-person',
    },
    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Reason cannot exceed 400 characters'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [600, 'Notes cannot exceed 600 characters'],
    },
    status: {
      type: String,
      enum: {
        values: APPOINTMENT_STATUSES,
        message: 'Invalid appointment status',
      },
      default: 'scheduled',
    },
    cancelledBy: {
      type: String,
      enum: ['patient', 'doctor', 'admin', null],
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Cancellation reason cannot exceed 300 characters'],
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    // Reminder tracking fields for atomic duplicate-reminder prevention
    reminderSentAt: {
      type: Date,
      default: null,
    },
    reminderStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

// Atomic database-level guard preventing concurrent double-booking of the same active slot
appointmentSchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['scheduled', 'confirmed'] } },
  }
)

appointmentSchema.index({ doctorId: 1, startAt: 1, status: 1 })
appointmentSchema.index({ patientId: 1, startAt: -1 })

const Appointment = mongoose.model('Appointment', appointmentSchema)

export default Appointment
