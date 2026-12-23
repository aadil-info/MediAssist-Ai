import { Router } from 'express'
import {
  getAdminAnalytics,
  getAdminDashboard,
  listAllAppointments,
  listAllDoctors,
  listAllUsers,
  updateDoctorVerification,
  updateUserStatus,
} from '../controllers/admin.controller.js'
import { authenticate, authorize } from '../middleware/auth.middleware.js'
import { USER_ROLES } from '../models/user.model.js'

const adminRouter = Router()

// Strict authentication and admin-only RBAC on every route in this router
adminRouter.use(authenticate, authorize(USER_ROLES.ADMIN))

adminRouter.get('/dashboard', getAdminDashboard)
adminRouter.get('/users', listAllUsers)
adminRouter.patch('/users/:id/status', updateUserStatus)
adminRouter.get('/doctors', listAllDoctors)
adminRouter.patch('/doctors/:id/verification', updateDoctorVerification)
adminRouter.get('/appointments', listAllAppointments)
adminRouter.get('/analytics', getAdminAnalytics)

export default adminRouter
