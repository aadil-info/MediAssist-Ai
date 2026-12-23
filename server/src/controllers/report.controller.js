import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import MedicalReport, { REPORT_LIMITS } from '../models/medicalReport.model.js'
import {
  extractTextFromPdf,
  redactPersonalIdentifiers,
  sanitizeFilename,
} from '../services/pdfService.js'
import { analyzeMedicalReport } from '../services/reportAnalysisService.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateObjectId } from '../utils/validators.js'

const ensurePrivateDir = async () => {
  await fs.mkdir(env.PRIVATE_UPLOADS_DIR, { recursive: true, mode: 0o700 })
}

const resolvePrivateFilePath = (fileReference) => {
  const safeName = path.basename(String(fileReference || ''))
  const resolved = path.resolve(env.PRIVATE_UPLOADS_DIR, safeName)
  const expectedPrefix = `${env.PRIVATE_UPLOADS_DIR}${path.sep}`

  if (!safeName || !resolved.startsWith(expectedPrefix)) {
    throw new ApiError(400, 'Invalid storage file reference')
  }

  return resolved
}

const removePrivateFileSilently = async (fileReference) => {
  if (!fileReference) return
  try {
    const filePath = resolvePrivateFilePath(fileReference)
    await fs.unlink(filePath)
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      console.error(`[REPORT] Failed to delete private file (code=${error?.code || 'unknown'})`)
    }
  }
}

const isConsentGranted = (value) => value === true || value === 'true'

const toReportSummary = (doc) => ({
  id: doc.id ?? doc._id,
  originalFilename: doc.originalFilename,
  fileSizeBytes: doc.fileSizeBytes,
  pageCount: doc.pageCount,
  parameterCount: Array.isArray(doc.analysis?.parameters)
    ? doc.analysis.parameters.length
    : (doc.parameterCount ?? 0),
  hasEmergencyWarning: Boolean(
    doc.analysis?.emergencyWarning?.hasWarning ?? doc.hasEmergencyWarning
  ),
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
})

/**
 * POST /api/reports/analyze
 * Accepts multipart/form-data with field "report" (PDF) and "consent" ("true").
 * Validates PDF magic bytes, extracts text, redacts obvious personal identifiers,
 * analyzes via Gemini, stores PDF privately, and clears raw extractedText unless explicitly configured to retain.
 */
export const uploadAndAnalyzeReport = asyncHandler(async (req, res) => {
  if (!isConsentGranted(req.body?.consent)) {
    throw new ApiError(
      400,
      'Explicit patient consent is required before uploading or analyzing a medical report'
    )
  }

  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Please attach a PDF file under the field name "report"')
  }

  const patientId = req.auth.userId
  const existingCount = await MedicalReport.countDocuments({ patientId })
  if (existingCount >= REPORT_LIMITS.MAX_REPORTS_PER_PATIENT) {
    throw new ApiError(
      400,
      `Report storage limit reached (${REPORT_LIMITS.MAX_REPORTS_PER_PATIENT} reports). Please delete older reports before uploading new ones.`
    )
  }

  const originalFilename = sanitizeFilename(req.file.originalname)
  const { text: extractedText, pageCount } = await extractTextFromPdf(req.file.buffer)
  const redactedText = redactPersonalIdentifiers(extractedText)
  const analysis = await analyzeMedicalReport(redactedText)

  // Save PDF to private non-public storage using an opaque UUID filename
  await ensurePrivateDir()
  const fileReference = `${crypto.randomUUID()}.pdf`
  const filePath = resolvePrivateFilePath(fileReference)
  await fs.writeFile(filePath, req.file.buffer, { mode: 0o600 })

  try {
    const report = await MedicalReport.create({
      patientId,
      originalFilename,
      fileReference,
      fileSizeBytes: req.file.size,
      pageCount,
      consentGrantedAt: new Date(),
      // Do not retain extracted medical text longer than required by default
      extractedText: env.RETAIN_EXTRACTED_TEXT ? redactedText : '',
      extractedTextRetained: env.RETAIN_EXTRACTED_TEXT,
      analysis,
    })

    res.status(201).json({
      success: true,
      message: 'Medical report analyzed successfully',
      data: {
        report: report.toJSON(),
      },
    })
  } catch (error) {
    await removePrivateFileSilently(fileReference)
    throw error
  }
})

/**
 * GET /api/reports?page=1&limit=20
 * Lists paginated report metadata strictly for the authenticated patient.
 * Excludes raw extractedText and private fileReference.
 */
export const listReports = asyncHandler(async (req, res) => {
  const rawPage = Number.parseInt(req.query.page, 10)
  const rawLimit = Number.parseInt(req.query.limit, 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), REPORT_LIMITS.MAX_PAGE_SIZE)
    : REPORT_LIMITS.DEFAULT_PAGE_SIZE
  const skip = (page - 1) * limit

  const filter = { patientId: req.auth.userId }

  const [total, reports] = await Promise.all([
    MedicalReport.countDocuments(filter),
    MedicalReport.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      reports: reports.map(toReportSummary),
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
 * GET /api/reports/:id
 * Returns the structured analysis for a single report owned by the authenticated patient.
 */
export const getReportById = asyncHandler(async (req, res) => {
  const reportId = validateObjectId(req.params.id, 'report ID')

  const report = await MedicalReport.findOne({
    _id: reportId,
    patientId: req.auth.userId,
  })

  if (!report) {
    throw new ApiError(404, 'Medical report not found')
  }

  res.status(200).json({
    success: true,
    data: {
      report: report.toJSON(),
    },
  })
})

/**
 * DELETE /api/reports/:id
 * Permanently deletes both the MongoDB record and the private PDF file on disk.
 */
export const deleteReport = asyncHandler(async (req, res) => {
  const reportId = validateObjectId(req.params.id, 'report ID')

  const deletedReport = await MedicalReport.findOneAndDelete({
    _id: reportId,
    patientId: req.auth.userId,
  }).select('+fileReference')

  if (!deletedReport) {
    throw new ApiError(404, 'Medical report not found')
  }

  await removePrivateFileSilently(deletedReport.fileReference)

  res.status(200).json({
    success: true,
    message: 'Medical report and stored file permanently deleted',
    data: {
      id: reportId,
    },
  })
})
