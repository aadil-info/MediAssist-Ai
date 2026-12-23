import { apiClient } from '@/services/apiClient'

export const MAX_REPORT_FILE_SIZE_MB = 10
export const MAX_REPORT_FILE_SIZE_BYTES = MAX_REPORT_FILE_SIZE_MB * 1024 * 1024
const ANALYZE_TIMEOUT_MS = 60000

/**
 * Uploads a PDF medical report with explicit patient consent to POST /api/reports/analyze.
 * Reuses apiClient so the Bearer JWT and 401 session handler apply automatically.
 *
 * @param {File} file
 * @param {boolean} consent
 * @param {(percent: number) => void} [onUploadProgress]
 */
export async function analyzeReportRequest(file, consent, onUploadProgress) {
  const formData = new FormData()
  formData.append('report', file)
  formData.append('consent', String(Boolean(consent)))

  const response = await apiClient.post('/reports/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: ANALYZE_TIMEOUT_MS,
    onUploadProgress: (progressEvent) => {
      if (!onUploadProgress || !progressEvent.total) return
      const percent = Math.min(
        100,
        Math.round((progressEvent.loaded * 100) / progressEvent.total)
      )
      onUploadProgress(percent)
    },
  })

  return response.data
}

/**
 * Lists paginated report metadata for the authenticated patient.
 */
export async function listReportsRequest({ page = 1, limit = 20 } = {}) {
  const response = await apiClient.get('/reports', { params: { page, limit } })
  return response.data
}

/**
 * Fetches structured analysis for a single report owned by the authenticated patient.
 */
export async function getReportRequest(id) {
  const response = await apiClient.get(`/reports/${id}`)
  return response.data
}

/**
 * Permanently deletes a report record and its private stored PDF file.
 */
export async function deleteReportRequest(id) {
  const response = await apiClient.delete(`/reports/${id}`)
  return response.data
}
