import mongoose from 'mongoose'

export const REPORT_LIMITS = Object.freeze({
  MAX_REPORTS_PER_PATIENT: 50,
  MAX_EXTRACTED_TEXT_LENGTH: 40000,
  MIN_EXTRACTED_TEXT_LENGTH: 20,
  MAX_FILENAME_LENGTH: 180,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 50,
})

export const REPORT_STATUS_VALUES = Object.freeze([
  'within_range',
  'low',
  'high',
  'outside_range',
  'unspecified',
])

const parameterSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    value: { type: String, default: '', trim: true, maxlength: 120 },
    unit: { type: String, default: '', trim: true, maxlength: 80 },
    referenceRange: { type: String, default: '', trim: true, maxlength: 160 },
    reportStatus: {
      type: String,
      enum: REPORT_STATUS_VALUES,
      default: 'unspecified',
    },
    explanation: { type: String, default: '', trim: true, maxlength: 800 },
  },
  { _id: false }
)

const terminologySchema = new mongoose.Schema(
  {
    term: { type: String, required: true, trim: true, maxlength: 120 },
    explanation: { type: String, default: '', trim: true, maxlength: 600 },
  },
  { _id: false }
)

const analysisSchema = new mongoose.Schema(
  {
    summary: { type: String, default: '', trim: true, maxlength: 2500 },
    parameters: { type: [parameterSchema], default: [] },
    terminology: { type: [terminologySchema], default: [] },
    itemsToDiscuss: { type: [String], default: [] },
    emergencyWarning: {
      hasWarning: { type: Boolean, default: false },
      message: { type: String, default: '', trim: true, maxlength: 600 },
    },
    disclaimer: { type: String, default: '', trim: true, maxlength: 600 },
    model: { type: String, default: '', trim: true, maxlength: 100 },
    analyzedAt: { type: Date, default: Date.now },
  },
  { _id: false }
)

const sanitizeTransform = (_doc, ret) => {
  ret.id = ret._id
  delete ret._id
  delete ret.__v
  delete ret.extractedText
  delete ret.fileReference
  return ret
}

const medicalReportSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
      index: true,
    },
    originalFilename: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
      maxlength: REPORT_LIMITS.MAX_FILENAME_LENGTH,
    },
    fileReference: {
      type: String,
      required: [true, 'Private storage file reference is required'],
      select: false,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    pageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    consentGrantedAt: {
      type: Date,
      required: [true, 'Explicit patient consent timestamp is required'],
    },
    // Cleared immediately after analysis by default so raw medical text is not retained longer than needed
    extractedText: {
      type: String,
      default: '',
      select: false,
    },
    extractedTextRetained: {
      type: Boolean,
      default: false,
    },
    analysis: {
      type: analysisSchema,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  }
)

medicalReportSchema.index({ patientId: 1, createdAt: -1 })

const MedicalReport = mongoose.model('MedicalReport', medicalReportSchema)

export default MedicalReport
