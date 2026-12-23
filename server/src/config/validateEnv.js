import { env } from './env.js'

/**
 * Validates required environment variables at server startup without ever
 * printing secret values. Fails fast in production for weak or missing secrets.
 */
export const validateStartupEnv = () => {
  const missingRequired = []

  if (!env.MONGODB_URI) missingRequired.push('MONGODB_URI')
  if (!env.JWT_SECRET) missingRequired.push('JWT_SECRET')

  if (missingRequired.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missingRequired.join(', ')}`
    )
  }

  if (env.JWT_SECRET.length < 32) {
    if (env.IS_PRODUCTION) {
      throw new Error('JWT_SECRET must be at least 32 characters long in production')
    }
    console.warn(
      '[SECURITY] JWT_SECRET is shorter than 32 characters; use a stronger random secret in production.'
    )
  }

  if (env.ALLOWED_ORIGINS.length === 0) {
    console.warn(
      '[SECURITY] CLIENT_URL is not configured; cross-origin browser requests will be blocked.'
    )
  }

  if (env.IS_PRODUCTION && !env.GEMINI_API_KEY) {
    console.warn(
      '[CONFIG] GEMINI_API_KEY is not set; AI assistant and report analysis endpoints will return 503.'
    )
  }

  if (env.IS_PRODUCTION && env.ALLOWED_ORIGINS.some((origin) => origin.startsWith('http://'))) {
    console.warn(
      '[SECURITY] One or more CLIENT_URL entries use HTTP instead of HTTPS in production.'
    )
  }
}
