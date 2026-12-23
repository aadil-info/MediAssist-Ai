import cron from 'node-cron'
import { env } from '../config/env.js'
import Appointment, {
  ACTIVE_APPOINTMENT_STATUSES,
} from '../models/appointment.model.js'
import Doctor from '../models/doctor.model.js'
import User from '../models/user.model.js'
import { sendAppointmentReminder } from './notificationService.js'

let scheduledTask = null
let isRunningTick = false

/**
 * Processes upcoming appointments within REMINDER_WINDOW_HOURS that have not yet received a reminder.
 * Atomically claims each appointment BEFORE sending so overlapping ticks or multiple instances
 * cannot send duplicate reminder emails or notifications.
 */
export const processUpcomingAppointmentReminders = async ({ now = new Date() } = {}) => {
  const windowEnd = new Date(
    now.getTime() + env.REMINDER_WINDOW_HOURS * 60 * 60 * 1000
  )

  const candidates = await Appointment.find({
    status: { $in: ACTIVE_APPOINTMENT_STATUSES },
    startAt: { $gt: now, $lte: windowEnd },
    reminderSentAt: null,
  })
    .select('_id')
    .limit(100)

  let processedCount = 0

  for (const candidate of candidates) {
    // Atomic claim: succeeds for only one worker/tick
    const claimed = await Appointment.findOneAndUpdate(
      {
        _id: candidate._id,
        status: { $in: ACTIVE_APPOINTMENT_STATUSES },
        reminderSentAt: null,
      },
      {
        $set: {
          reminderSentAt: now,
          reminderStatus: 'sent',
        },
      },
      { returnDocument: 'after' }
    )

    if (!claimed) continue

    try {
      const [doctor, patient] = await Promise.all([
        Doctor.findById(claimed.doctorId).select('name userId'),
        User.findById(claimed.patientId).select('name email'),
      ])

      const ok = await sendAppointmentReminder({
        appointment: claimed,
        doctor,
        patient,
      })

      if (!ok) {
        await Appointment.updateOne(
          { _id: claimed._id },
          { $set: { reminderStatus: 'failed' } }
        )
      }

      processedCount += 1
    } catch (error) {
      console.error(
        `[REMINDER] Failed processing appointment reminder: ${error?.message || 'unknown'}`
      )
      await Appointment.updateOne(
        { _id: claimed._id },
        { $set: { reminderStatus: 'failed' } }
      ).catch(() => {})
    }
  }

  return { checked: candidates.length, processed: processedCount }
}

/**
 * Starts the timezone-aware node-cron appointment reminder scheduler.
 */
export const startReminderScheduler = () => {
  if (!env.REMINDER_SCHEDULER_ENABLED) {
    console.info('[REMINDER] Scheduler disabled via REMINDER_SCHEDULER_ENABLED=false')
    return null
  }

  if (scheduledTask) {
    return scheduledTask
  }

  if (!cron.validate(env.REMINDER_CRON_SCHEDULE)) {
    console.error('[REMINDER] Invalid REMINDER_CRON_SCHEDULE expression; scheduler not started')
    return null
  }

  scheduledTask = cron.schedule(
    env.REMINDER_CRON_SCHEDULE,
    async () => {
      if (isRunningTick) return
      isRunningTick = true
      try {
        await processUpcomingAppointmentReminders()
      } catch (error) {
        console.error(`[REMINDER] Tick error: ${error?.message || 'unknown'}`)
      } finally {
        isRunningTick = false
      }
    },
    {
      timezone: env.APP_TIMEZONE,
    }
  )

  console.info(
    `[REMINDER] Scheduler started (${env.REMINDER_CRON_SCHEDULE}, timezone=${env.APP_TIMEZONE})`
  )

  return scheduledTask
}

/**
 * Stops the cron scheduler cleanly during graceful shutdown.
 */
export const stopReminderScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop()
    scheduledTask = null
    console.info('[REMINDER] Scheduler stopped')
  }
}
