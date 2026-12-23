import Notification from '../models/notification.model.js'
import { ApiError } from '../utils/ApiError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { validateObjectId } from '../utils/validators.js'

/**
 * GET /api/notifications?page=1&limit=20&unreadOnly=false
 * Lists paginated notifications and live unread count strictly for the authenticated user.
 */
export const listNotifications = asyncHandler(async (req, res) => {
  const rawPage = Number.parseInt(req.query.page, 10)
  const rawLimit = Number.parseInt(req.query.limit, 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(rawLimit, 1), 50)
    : 20
  const skip = (page - 1) * limit

  const userFilter = { userId: req.auth.userId }
  const listFilter =
    req.query.unreadOnly === 'true'
      ? { ...userFilter, isRead: false }
      : userFilter

  const [total, unreadCount, notifications] = await Promise.all([
    Notification.countDocuments(listFilter),
    Notification.countDocuments({ ...userFilter, isRead: false }),
    Notification.find(listFilter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
  ])

  const totalPages = Math.max(1, Math.ceil(total / limit))

  res.status(200).json({
    success: true,
    data: {
      notifications: notifications.map((doc) => doc.toJSON()),
      unreadCount,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    },
  })
})

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification owned by the authenticated user as read.
 */
export const markNotificationRead = asyncHandler(async (req, res) => {
  const notificationId = validateObjectId(req.params.id, 'notification ID')

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId: req.auth.userId },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  )

  if (!notification) {
    throw new ApiError(404, 'Notification not found')
  }

  const unreadCount = await Notification.countDocuments({
    userId: req.auth.userId,
    isRead: false,
  })

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
    data: {
      notification: notification.toJSON(),
      unreadCount,
    },
  })
})

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the authenticated user as read.
 */
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.auth.userId, isRead: false },
    { $set: { isRead: true } }
  )

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
    data: {
      modifiedCount: result.modifiedCount ?? 0,
      unreadCount: 0,
    },
  })
})

/**
 * DELETE /api/notifications/:id
 * Permanently deletes a notification owned by the authenticated user.
 */
export const deleteNotification = asyncHandler(async (req, res) => {
  const notificationId = validateObjectId(req.params.id, 'notification ID')

  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    userId: req.auth.userId,
  })

  if (!deleted) {
    throw new ApiError(404, 'Notification not found')
  }

  const unreadCount = await Notification.countDocuments({
    userId: req.auth.userId,
    isRead: false,
  })

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully',
    data: {
      id: notificationId,
      unreadCount,
    },
  })
})
