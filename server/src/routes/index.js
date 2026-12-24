import { Router } from 'express'
import adminRouter from './admin.routes.js'
import aiRouter from './aiRoutes.js'
import appointmentRouter from './appointment.routes.js'
import authRouter from './auth.routes.js'
import conversationRouter from './conversation.routes.js'
import doctorRouter from './doctor.routes.js'
import healthRouter from './health.routes.js'
import notificationRouter from './notification.routes.js'
import reportRouter from './report.routes.js'
import userRouter from './user.routes.js'

const apiRouter = Router()

// Health check
apiRouter.use('/health', healthRouter)

// Authentication routes
apiRouter.use('/auth', authRouter)

// AI Health Assistant routes (ephemeral, non-persisted chat)
apiRouter.use('/ai', aiRouter)

// Saved AI Conversation History routes
apiRouter.use('/conversations', conversationRouter)

// Medical Report Analyzer routes
apiRouter.use('/reports', reportRouter)

// Doctor Discovery & Availability routes
apiRouter.use('/doctors', doctorRouter)

// Appointment Booking & Management routes
apiRouter.use('/appointments', appointmentRouter)

// Notification routes
apiRouter.use('/notifications', notificationRouter)

// Admin Dashboard & Analytics routes
apiRouter.use('/admin', adminRouter)

// User Profile & Avatar routes
apiRouter.use('/users', userRouter)

export default apiRouter
