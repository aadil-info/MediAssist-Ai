import mongoose from 'mongoose'

export const CONVERSATION_LIMITS = Object.freeze({
  MAX_CONVERSATIONS_PER_USER: 100,
  MAX_MESSAGES_PER_CONVERSATION: 100,
  CONTEXT_MESSAGE_LIMIT: 16,
  MAX_TITLE_LENGTH: 120,
  MAX_STORED_MESSAGE_LENGTH: 8000,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 50,
})

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: {
        values: ['user', 'assistant'],
        message: 'Message role must be user or assistant',
      },
      required: [true, 'Message role is required'],
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      maxlength: [
        CONVERSATION_LIMITS.MAX_STORED_MESSAGE_LENGTH,
        `Message content cannot exceed ${CONVERSATION_LIMITS.MAX_STORED_MESSAGE_LENGTH} characters`,
      ],
    },
    timestamp: {
      type: Date,
      default: Date.now,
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

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Conversation title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [
        CONVERSATION_LIMITS.MAX_TITLE_LENGTH,
        `Title cannot exceed ${CONVERSATION_LIMITS.MAX_TITLE_LENGTH} characters`,
      ],
      default: 'New Conversation',
    },
    consentGrantedAt: {
      type: Date,
      required: [true, 'User consent timestamp is required to store conversations'],
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

// Optimize paginated listing scoped per user, most recently updated first
conversationSchema.index({ userId: 1, updatedAt: -1 })

const Conversation = mongoose.model('Conversation', conversationSchema)

export default Conversation
