import mongoose from 'mongoose'

export const NOTIFICATION_TYPES = Object.freeze([
  'appointment_booked',
  'appointment_confirmed',
  'appointment_cancelled',
  'appointment_completed',
  'appointment_reminder',
  'system',
])

const sanitizeTransform = (_doc, ret) => {
  ret.id = ret._id
  delete ret._id
  delete ret.__v
  delete ret.dedupeKey
  return ret
}

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [600, 'Message cannot exceed 600 characters'],
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: 'Invalid notification type',
      },
      default: 'system',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    relatedAppointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    // Optional idempotency key preventing duplicate reminders for the same user/event
    dedupeKey: {
      type: String,
      default: undefined,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 })
notificationSchema.index(
  { userId: 1, dedupeKey: 1 },
  { unique: true, sparse: true }
)

const Notification = mongoose.model('Notification', notificationSchema)

export default Notification
