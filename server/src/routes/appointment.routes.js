import { Router } from 'express'
import {
  bookAppointment,
  cancelAppointment,
  getAppointmentById,
  listDoctorAppointments,
  listMyAppointments,
  updateAppointmentStatus,
} from '../controllers/appointment.controller.js'
import { authenticate, authorize } from '../middleware/auth.middleware.js'
import { USER_ROLES } from '../models/user.model.js'

const appointmentRouter = Router()

// All appointment routes require authentication
appointmentRouter.use(authenticate)

// Patient routes
appointmentRouter.post('/', authorize(USER_ROLES.PATIENT), bookAppointment)
appointmentRouter.get('/my', authorize(USER_ROLES.PATIENT), listMyAppointments)

// Doctor routes
appointmentRouter.get('/doctor', authorize(USER_ROLES.DOCTOR), listDoctorAppointments)
appointmentRouter.patch(
  '/:id/status',
  authorize(USER_ROLES.DOCTOR),
  updateAppointmentStatus
)

// Shared ownership-checked routes
appointmentRouter.get(
  '/:id',
  authorize(USER_ROLES.PATIENT, USER_ROLES.DOCTOR, USER_ROLES.ADMIN),
  getAppointmentById
)
appointmentRouter.patch(
  '/:id/cancel',
  authorize(USER_ROLES.PATIENT, USER_ROLES.DOCTOR),
  cancelAppointment
)

export default appointmentRouter
