import { Router } from 'express'
import {
  createDoctorProfile,
  getDoctorAvailableSlots,
  getDoctorById,
  getMyDoctorProfile,
  listDoctors,
  listSpecializations,
  updateDoctorAvailability,
  updateDoctorProfile,
  verifyDoctor,
} from '../controllers/doctor.controller.js'
import { authenticate, authorize } from '../middleware/auth.middleware.js'
import { USER_ROLES } from '../models/user.model.js'

const doctorRouter = Router()

// Public / authenticated discovery routes
doctorRouter.get('/', listDoctors)
doctorRouter.get('/specializations', listSpecializations)

// Doctor self-management routes (must be declared before /:id)
doctorRouter.get('/me/profile', authenticate, authorize(USER_ROLES.DOCTOR), getMyDoctorProfile)
doctorRouter.post('/profile', authenticate, authorize(USER_ROLES.DOCTOR), createDoctorProfile)
doctorRouter.patch('/profile', authenticate, authorize(USER_ROLES.DOCTOR), updateDoctorProfile)
doctorRouter.put(
  '/availability',
  authenticate,
  authorize(USER_ROLES.DOCTOR),
  updateDoctorAvailability
)

// Public doctor profile and available slots
doctorRouter.get('/:id', getDoctorById)
doctorRouter.get('/:id/slots', getDoctorAvailableSlots)

// Admin-only verification endpoint
doctorRouter.patch('/:id/verify', authenticate, authorize(USER_ROLES.ADMIN), verifyDoctor)

export default doctorRouter
