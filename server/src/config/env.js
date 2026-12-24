import path from 'node:path'
import { fileURLToPath } from 'node:url'
import 'dotenv/config'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(__dirname, '../..')

const parseAllowedOrigins = (value) =>
  (value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)

const nodeEnv = process.env.NODE_ENV || 'development'
const maxReportMb = Number.parseFloat(process.env.MAX_REPORT_FILE_SIZE_MB)
const resolvedMaxReportMb =
  Number.isFinite(maxReportMb) && maxReportMb > 0 && maxReportMb <= 25
    ? maxReportMb
    : 10

/**
 * Centralized environment configuration loaded from process.env via dotenv.
 * No credentials or secrets are hardcoded.
 */
export const env = {
  NODE_ENV: nodeEnv,
  IS_PRODUCTION: nodeEnv === 'production',
  PORT: Number.parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || '',
  CLIENT_URL: process.env.CLIENT_URL || '',
  ALLOWED_ORIGINS: parseAllowedOrigins(process.env.CLIENT_URL),
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  MAX_REPORT_FILE_SIZE_MB: resolvedMaxReportMb,
  MAX_REPORT_FILE_SIZE_BYTES: Math.floor(resolvedMaxReportMb * 1024 * 1024),
  PRIVATE_UPLOADS_DIR: process.env.PRIVATE_UPLOADS_DIR
    ? path.resolve(process.env.PRIVATE_UPLOADS_DIR)
    : path.join(serverRoot, 'storage', 'private-reports'),
  RETAIN_EXTRACTED_TEXT: process.env.RETAIN_EXTRACTED_TEXT === 'true',
  EMAIL_ENABLED: process.env.EMAIL_ENABLED === 'true',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number.parseInt(process.env.SMTP_PORT, 10) || 587,
  SMTP_SECURE: process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'MediAssist AI <no-reply@mediassist.local>',
  APP_TIMEZONE: process.env.APP_TIMEZONE || 'UTC',
  REMINDER_CRON_SCHEDULE: process.env.REMINDER_CRON_SCHEDULE || '*/15 * * * *',
  REMINDER_WINDOW_HOURS:
    Number.parseInt(process.env.REMINDER_WINDOW_HOURS, 10) || 24,
  REMINDER_SCHEDULER_ENABLED:
    process.env.REMINDER_SCHEDULER_ENABLED !== 'false',
  AVATAR_STORAGE_PROVIDER: (process.env.AVATAR_STORAGE_PROVIDER || 'local').toLowerCase(),
  AVATARS_DIR: process.env.AVATARS_DIR
    ? path.resolve(process.env.AVATARS_DIR)
    : path.join(serverRoot, 'storage', 'avatars'),
  MAX_AVATAR_SIZE_BYTES: 5 * 1024 * 1024,
  IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY || '',
  IMAGEKIT_URL_ENDPOINT: process.env.IMAGEKIT_URL_ENDPOINT || '',
  IMAGEKIT_FOLDER: process.env.IMAGEKIT_FOLDER || '/mediassist-avatars',
}
