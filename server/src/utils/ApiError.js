/**
 * Reusable HTTP error class for consistent API error responses.
 */
export class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g., 400, 404, 500)
   * @param {string} message - Safe client-facing error message
   * @param {Array<unknown>} [errors=[]] - Optional structured error details
   */
  constructor(statusCode, message, errors = []) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.errors = errors
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}
