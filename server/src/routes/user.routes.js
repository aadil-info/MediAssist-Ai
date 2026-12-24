import { Router } from 'express'
import {
  deleteMyAvatar,
  getMyProfile,
  serveAvatarFile,
  updateMyProfile,
  uploadMyAvatar,
} from '../controllers/user.controller.js'
import { authenticate } from '../middleware/auth.middleware.js'
import { createRateLimiter } from '../middleware/rateLimit.middleware.js'
import { uploadAvatarImage } from '../middleware/upload.middleware.js'

const userRouter = Router()

const avatarUploadLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 20,
  message: 'Too many profile picture uploads. Please try again later.',
})

// Serves UUID-named non-medical avatar images for browser <img> rendering
userRouter.get('/avatars/:filename', serveAvatarFile)

// Protected profile routes (strictly scoped to authenticated user)
userRouter.use('/me', authenticate)
userRouter.get('/me', getMyProfile)
userRouter.patch('/me', updateMyProfile)
userRouter.post('/me/avatar', avatarUploadLimiter, uploadAvatarImage, uploadMyAvatar)
userRouter.delete('/me/avatar', deleteMyAvatar)

export default userRouter
