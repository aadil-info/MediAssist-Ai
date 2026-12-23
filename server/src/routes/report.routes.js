import { Router } from 'express'
import {
  deleteReport,
  getReportById,
  listReports,
  uploadAndAnalyzeReport,
} from '../controllers/report.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'
import { uploadReportPdf } from '../middleware/upload.middleware.js'

const reportRouter = Router()

// Limit PDF analysis uploads per patient to prevent AI cost abuse
const reportAnalyzeLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 6,
  message: 'Too many report uploads in a short time. Please wait a minute and try again.',
})

// All report endpoints require a valid JWT
reportRouter.use(authenticate)

reportRouter.post('/analyze', reportAnalyzeLimiter, uploadReportPdf, uploadAndAnalyzeReport)
reportRouter.get('/', listReports)
reportRouter.get('/:id', getReportById)
reportRouter.delete('/:id', deleteReport)

export default reportRouter
