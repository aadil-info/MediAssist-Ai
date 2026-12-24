import path from 'node:path'
import multer from 'multer'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const pdfFileFilter = (_req, file, callback) => {
  const ext = path.extname(file.originalname || '').toLowerCase()
  const isPdfMime = file.mimetype === 'application/pdf'

  if (ext !== '.pdf' || !isPdfMime) {
    return callback(
      new ApiError(400, 'Only valid PDF files (.pdf) are allowed for report analysis')
    )
  }

  return callback(null, true)
}

const pdfUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_REPORT_FILE_SIZE_BYTES,
    files: 1,
    fields: 5,
  },
  fileFilter: pdfFileFilter,
}).single('report')

/**
 * Multer middleware accepting a single PDF under field name "report".
 * Buffers in memory first so magic-byte PDF content verification succeeds before writing to private disk storage.
 */
export const uploadReportPdf = (req, res, next) => {
  pdfUploader(req, res, (err) => {
    if (!err) {
      return next()
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(
            413,
            `PDF file exceeds the maximum allowed size of ${env.MAX_REPORT_FILE_SIZE_MB} MB`
          )
        )
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new ApiError(400, 'Please upload a single PDF file under the field name "report"')
        )
      }
      return next(new ApiError(400, 'File upload failed. Please check the file and try again.'))
    }

    return next(err)
  })
}

const ALLOWED_IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

const avatarFileFilter = (_req, file, callback) => {
  const ext = path.extname(file.originalname || '').toLowerCase()
  const mime = String(file.mimetype || '').toLowerCase()

  if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) || !ALLOWED_IMAGE_MIMES.has(mime)) {
    return callback(
      new ApiError(400, 'Only JPG, JPEG, PNG, and WebP image files are allowed')
    )
  }

  return callback(null, true)
}

const avatarUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_AVATAR_SIZE_BYTES,
    files: 1,
    fields: 2,
  },
  fileFilter: avatarFileFilter,
}).single('avatar')

/**
 * Multer middleware accepting a single profile picture (max 5 MB) under field name "avatar".
 * Buffers in memory first so magic-byte image content validation runs before storage.
 */
export const uploadAvatarImage = (req, res, next) => {
  avatarUploader(req, res, (err) => {
    if (!err) {
      return next()
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(413, 'Profile picture must be 5 MB or smaller'))
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new ApiError(400, 'Please upload a single image under the field name "avatar"')
        )
      }
      return next(new ApiError(400, 'Image upload failed. Please try again.'))
    }

    return next(err)
  })
}
