import Notification from '../models/notification.model.js'
import User from '../models/user.model.js'
import { env } from '../config/env.js'
import { formatAppointmentDateTime, sendEmail } from './emailService.js'

/**
 * Creates a persistent in-app notification.
 * When dedupeKey is provided, duplicate inserts (code 11000) are safely ignored.
 */
export const createInAppNotification = async ({
  userId,
  title,
  message,
  type = 'system',
  relatedAppointmentId = null,
  dedupeKey,
}) => {
  if (!userId) return null

  try {
    const payload = {
      userId,
      title,
      message,
      type,
      relatedAppointmentId,
    }
    if (dedupeKey) {
      payload.dedupeKey = dedupeKey
    }
    return await Notification.create(payload)
  } catch (error) {
    if (error?.code === 11000) {
      return null
    }
    console.error(`[NOTIFICATION] Failed to create notification (code=${error?.code || 'DB_ERROR'})`)
    return null
  }
}

const resolveUsers = async (patientId, doctorUserId) => {
  const [patient, doctorUser] = await Promise.all([
    patientId ? User.findById(patientId).select('name email') : null,
    doctorUserId ? User.findById(doctorUserId).select('name email') : null,
  ])
  return { patient, doctorUser }
}

const formatVisitLabel = (visitType) =>
  visitType === 'video' ? 'video consultation' : 'in-person visit'

/**
 * Sends booking confirmation in-app notifications and optional privacy-safe emails
 * to both patient and doctor. Never throws into the booking request path.
 */
export const notifyAppointmentBooked = async ({ appointment, doctor }) => {
  try {
    const { patient, doctorUser } = await resolveUsers(
      appointment.patientId,
      doctor?.userId
    )
    const when = `${formatAppointmentDateTime(appointment.startAt)} (${env.APP_TIMEZONE})`
    const visitLabel = formatVisitLabel(appointment.visitType)
    const doctorName = doctor?.name || doctorUser?.name || 'your doctor'
    const patientName = patient?.name || 'A patient'

    await Promise.allSettled([
      createInAppNotification({
        userId: appointment.patientId,
        title: 'Appointment Scheduled',
        message: `Your ${visitLabel} with ${doctorName} is scheduled for ${when}.`,
        type: 'appointment_booked',
        relatedAppointmentId: appointment._id,
        dedupeKey: `booked:patient:${appointment._id}`,
      }),
      doctor?.userId
        ? createInAppNotification({
            userId: doctor.userId,
            title: 'New Appointment Booked',
            message: `${patientName} booked a ${visitLabel} for ${when}.`,
            type: 'appointment_booked',
            relatedAppointmentId: appointment._id,
            dedupeKey: `booked:doctor:${appointment._id}`,
          })
        : Promise.resolve(),
      patient?.email
        ? sendEmail({
            to: patient.email,
            subject: 'MediAssist AI: Appointment Confirmation',
            heading: 'Your appointment has been scheduled',
            bodyParagraphs: [
              `Hello ${patient.name || 'Patient'},`,
              `Your ${visitLabel} with ${doctorName} is scheduled for ${when}.`,
              'Please sign in to MediAssist AI to view or manage your booking.',
            ],
          })
        : Promise.resolve(),
      doctorUser?.email
        ? sendEmail({
            to: doctorUser.email,
            subject: 'MediAssist AI: New Appointment Scheduled',
            heading: 'A new appointment has been booked',
            bodyParagraphs: [
              `Hello ${doctorUser.name || 'Doctor'},`,
              `A ${visitLabel} has been scheduled on ${when}.`,
              'Please sign in to your Doctor Dashboard to review and confirm.',
            ],
          })
        : Promise.resolve(),
    ])
  } catch (error) {
    console.error(`[NOTIFICATION] Booking notification error: ${error?.message || 'unknown'}`)
  }
}

/**
 * Sends cancellation in-app notifications and optional privacy-safe emails
 * to both patient and doctor. Never throws into the cancellation request path.
 */
export const notifyAppointmentCancelled = async ({
  appointment,
  doctor,
  cancelledByRole,
}) => {
  try {
    const { patient, doctorUser } = await resolveUsers(
      appointment.patientId,
      doctor?.userId
    )
    const when = `${formatAppointmentDateTime(appointment.startAt)} (${env.APP_TIMEZONE})`
    const actor = cancelledByRole === 'doctor' ? 'the doctor' : 'the patient'
    const doctorName = doctor?.name || doctorUser?.name || 'your doctor'

    await Promise.allSettled([
      createInAppNotification({
        userId: appointment.patientId,
        title: 'Appointment Cancelled',
        message: `Your appointment with ${doctorName} on ${when} was cancelled by ${actor}.`,
        type: 'appointment_cancelled',
        relatedAppointmentId: appointment._id,
        dedupeKey: `cancelled:patient:${appointment._id}`,
      }),
      doctor?.userId
        ? createInAppNotification({
            userId: doctor.userId,
            title: 'Appointment Cancelled',
            message: `The appointment scheduled for ${when} was cancelled by ${actor}.`,
            type: 'appointment_cancelled',
            relatedAppointmentId: appointment._id,
            dedupeKey: `cancelled:doctor:${appointment._id}`,
          })
        : Promise.resolve(),
      patient?.email
        ? sendEmail({
            to: patient.email,
            subject: 'MediAssist AI: Appointment Cancelled',
            heading: 'Appointment cancellation notice',
            bodyParagraphs: [
              `Hello ${patient.name || 'Patient'},`,
              `Your appointment with ${doctorName} scheduled for ${when} has been cancelled by ${actor}.`,
              'You can book another time slot anytime inside MediAssist AI.',
            ],
          })
        : Promise.resolve(),
      doctorUser?.email
        ? sendEmail({
            to: doctorUser.email,
            subject: 'MediAssist AI: Appointment Cancelled',
            heading: 'Appointment cancellation notice',
            bodyParagraphs: [
              `Hello ${doctorUser.name || 'Doctor'},`,
              `The appointment scheduled for ${when} has been cancelled by ${actor}.`,
              'This time slot is now open again in your schedule.',
            ],
          })
        : Promise.resolve(),
    ])
  } catch (error) {
    console.error(`[NOTIFICATION] Cancellation notification error: ${error?.message || 'unknown'}`)
  }
}

/**
 * Notifies patient when a doctor confirms or completes an appointment.
 */
export const notifyAppointmentStatusUpdated = async ({
  appointment,
  doctor,
  status,
}) => {
  if (status !== 'confirmed' && status !== 'completed') return

  try {
    const when = `${formatAppointmentDateTime(appointment.startAt)} (${env.APP_TIMEZONE})`
    const doctorName = doctor?.name || 'your doctor'
    const isConfirmed = status === 'confirmed'

    await createInAppNotification({
      userId: appointment.patientId,
      title: isConfirmed ? 'Appointment Confirmed' : 'Appointment Completed',
      message: isConfirmed
        ? `${doctorName} has confirmed your appointment scheduled for ${when}.`
        : `Your appointment with ${doctorName} on ${when} has been marked completed.`,
      type: isConfirmed ? 'appointment_confirmed' : 'appointment_completed',
      relatedAppointmentId: appointment._id,
      dedupeKey: `status:${status}:${appointment._id}`,
    })
  } catch (error) {
    console.error(`[NOTIFICATION] Status notification error: ${error?.message || 'unknown'}`)
  }
}

/**
 * Sends a single appointment reminder (in-app + optional email) without medical details.
 */
export const sendAppointmentReminder = async ({ appointment, doctor, patient }) => {
  const when = `${formatAppointmentDateTime(appointment.startAt)} (${env.APP_TIMEZONE})`
  const visitLabel = formatVisitLabel(appointment.visitType)
  const doctorName = doctor?.name || 'your doctor'

  await createInAppNotification({
    userId: appointment.patientId,
    title: 'Upcoming Appointment Reminder',
    message: `Reminder: You have a ${visitLabel} with ${doctorName} scheduled for ${when}.`,
    type: 'appointment_reminder',
    relatedAppointmentId: appointment._id,
    dedupeKey: `reminder:patient:${appointment._id}`,
  })

  if (doctor?.userId) {
    await createInAppNotification({
      userId: doctor.userId,
      title: 'Upcoming Appointment Reminder',
      message: `Reminder: You have a ${visitLabel} scheduled for ${when}.`,
      type: 'appointment_reminder',
      relatedAppointmentId: appointment._id,
      dedupeKey: `reminder:doctor:${appointment._id}`,
    })
  }

  let emailSent = false
  if (patient?.email) {
    const result = await sendEmail({
      to: patient.email,
      subject: 'MediAssist AI: Upcoming Appointment Reminder',
      heading: 'Reminder for your upcoming appointment',
      bodyParagraphs: [
        `Hello ${patient.name || 'Patient'},`,
        `This is a reminder for your upcoming ${visitLabel} with ${doctorName} on ${when}.`,
        'Sign in to MediAssist AI if you need to review or cancel your booking.',
      ],
    })
    emailSent = result.sent || Boolean(result.skipped)
  } else {
    emailSent = true
  }

  return emailSent
}
