import { Router } from 'express'
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notification.controller.js'
import { authenticate, authorize } from '../middleware/auth.middleware.js'
import { USER_ROLES } from '../models/user.model.js'

const notificationRouter = Router()

// All notification routes require authentication and are strictly scoped to req.auth.userId
notificationRouter.use(authenticate)
notificationRouter.use(
  authorize(USER_ROLES.PATIENT, USER_ROLES.DOCTOR, USER_ROLES.ADMIN)
)

notificationRouter.get('/', listNotifications)
// Declare /read-all before /:id routes
notificationRouter.patch('/read-all', markAllNotificationsRead)
notificationRouter.patch('/:id/read', markNotificationRead)
notificationRouter.delete('/:id', deleteNotification)

export default notificationRouter
