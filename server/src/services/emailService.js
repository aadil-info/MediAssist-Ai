import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

let cachedTransporter = null
let cachedSignature = null

const isSmtpConfigured = () =>
  Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS)

const getTransporter = () => {
  const signature = `${env.SMTP_HOST}:${env.SMTP_PORT}:${env.SMTP_SECURE}:${env.SMTP_USER}`
  if (!cachedTransporter || cachedSignature !== signature) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    })
    cachedSignature = signature
  }
  return cachedTransporter
}

/**
 * Formats an appointment UTC Date in the configured application timezone.
 */
export const formatAppointmentDateTime = (dateValue, timeZone = env.APP_TIMEZONE) => {
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return 'Scheduled time'

  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone,
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(date)
  }
}

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const wrapEmailHtml = ({ heading, bodyParagraphs }) => `
  <div style="font-family: Inter, Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
    <div style="background: linear-gradient(90deg, #2563eb, #0d9488); padding: 20px 24px; color: #ffffff;">
      <h2 style="margin: 0; font-size: 18px; font-weight: 700;">MediAssist AI</h2>
    </div>
    <div style="padding: 24px;">
      <h3 style="margin: 0 0 12px; font-size: 16px; color: #0f172a;">${escapeHtml(heading)}</h3>
      ${bodyParagraphs
        .map(
          (p) =>
            `<p style="margin: 0 0 12px; font-size: 14px; line-height: 1.55; color: #334155;">${escapeHtml(p)}</p>`
        )
        .join('')}
      <p style="margin: 20px 0 0; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
        For your privacy, no medical details are included in this email. Please sign in to MediAssist AI to manage your appointments.
      </p>
    </div>
  </div>
`.trim()

/**
 * Reusable Nodemailer sender with safe development defaults.
 * Does NOT send real emails unless EMAIL_ENABLED=true and SMTP credentials are configured.
 * Handles delivery errors gracefully without throwing or logging credentials/email bodies.
 *
 * @returns {Promise<{ sent: boolean, skipped?: boolean, errorCode?: string }>}
 */
export const sendEmail = async ({ to, subject, heading, bodyParagraphs }) => {
  if (!to || typeof to !== 'string') {
    return { sent: false, skipped: true }
  }

  if (!env.EMAIL_ENABLED || !isSmtpConfigured()) {
    console.info('[EMAIL] Delivery skipped (EMAIL_ENABLED=false or SMTP not configured)')
    return { sent: false, skipped: true }
  }

  try {
    const transporter = getTransporter()
    const text = [heading, '', ...bodyParagraphs, '', 'Sign in to MediAssist AI to manage your appointments.'].join('\n')
    const html = wrapEmailHtml({ heading, bodyParagraphs })

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      text,
      html,
    })

    return { sent: true }
  } catch (error) {
    console.error(`[EMAIL] Delivery failed (code=${error?.code || 'SMTP_ERROR'})`)
    return { sent: false, errorCode: error?.code || 'SMTP_ERROR' }
  }
}
