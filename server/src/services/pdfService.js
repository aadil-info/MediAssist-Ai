import path from 'node:path'
import { PDFParse } from 'pdf-parse'
import { REPORT_LIMITS } from '../models/medicalReport.model.js'
import { ApiError } from '../utils/ApiError.js'

const PDF_MAGIC_SIGNATURE = '%PDF-'

/**
 * Verifies actual PDF file content by inspecting the leading magic bytes.
 */
export const isPdfBuffer = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < PDF_MAGIC_SIGNATURE.length) {
    return false
  }
  return buffer.subarray(0, PDF_MAGIC_SIGNATURE.length).toString('ascii') === PDF_MAGIC_SIGNATURE
}

/**
 * Sanitizes an uploaded filename to a safe basename without path traversal or control chars.
 */
export const sanitizeFilename = (rawName = 'report.pdf') => {
  const base = path.basename(String(rawName))
  const cleaned = base
    .replace(/[\r\n\t\0<>:"/\\|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()

  const safe = cleaned || 'report.pdf'
  return safe.length > REPORT_LIMITS.MAX_FILENAME_LENGTH
    ? `${safe.slice(0, REPORT_LIMITS.MAX_FILENAME_LENGTH - 4)}.pdf`
    : safe
}

/**
 * Best-effort redaction of common personal identifiers before sending extracted
 * report text to the external AI model.
 */
export const redactPersonalIdentifiers = (rawText) => {
  if (typeof rawText !== 'string') return ''

  return rawText
    // Redact emails
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]')
    // Redact common phone patterns
    .replace(/(?:\+?\d[\d\s\-()]{8,}\d)/g, '[REDACTED_PHONE]')
    // Redact labeled identity lines (patient name, MRN, DOB, address, IDs)
    .replace(
      /^(\s*(?:patient\s*name|name|dob|date\s*of\s*birth|mrn|medical\s*record\s*(?:no|number|#)|patient\s*id|uhid|aadhaar|ssn|phone|mobile|address|email)\s*[:#-]\s*).+$/gim,
      '$1[REDACTED]'
    )
}

/**
 * Reusable PDF text extraction service built on pdf-parse v2 (PDFParse class).
 * Always destroys the parser instance to avoid leaking memory/handles.
 * Never logs extracted PDF contents.
 *
 * @param {Buffer} buffer
 * @returns {Promise<{ text: string, pageCount: number }>}
 */
export const extractTextFromPdf = async (buffer) => {
  if (!isPdfBuffer(buffer)) {
    throw new ApiError(
      400,
      'The uploaded file is not a valid PDF document (invalid file signature)'
    )
  }

  const parser = new PDFParse({ data: buffer })

  try {
    const result = await parser.getText()
    const rawText = typeof result?.text === 'string' ? result.text.trim() : ''
    const pageCount = Number.isInteger(result?.total)
      ? result.total
      : Array.isArray(result?.pages)
        ? result.pages.length
        : 0

    const nonWhitespaceLength = rawText.replace(/\s+/g, '').length
    if (nonWhitespaceLength < REPORT_LIMITS.MIN_EXTRACTED_TEXT_LENGTH) {
      throw new ApiError(
        422,
        'Could not extract readable text from this PDF. Please upload a text-based PDF report (scanned image-only PDFs are not supported yet).'
      )
    }

    const boundedText =
      rawText.length > REPORT_LIMITS.MAX_EXTRACTED_TEXT_LENGTH
        ? rawText.slice(0, REPORT_LIMITS.MAX_EXTRACTED_TEXT_LENGTH)
        : rawText

    return { text: boundedText, pageCount }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error
    }

    if (error?.name === 'PasswordException') {
      throw new ApiError(
        400,
        'Password-protected PDF files cannot be analyzed. Please upload an unlocked PDF.'
      )
    }

    if (
      error?.name === 'InvalidPDFException' ||
      error?.name === 'FormatError'
    ) {
      throw new ApiError(
        400,
        'The uploaded PDF file appears corrupted or invalid and could not be read.'
      )
    }

    console.error(`[PDF] Failed to extract text (type=${error?.name || 'Error'})`)
    throw new ApiError(
      422,
      'Failed to extract text from the uploaded PDF. Please verify the file and try again.'
    )
  } finally {
    await parser.destroy().catch(() => {})
  }
}
