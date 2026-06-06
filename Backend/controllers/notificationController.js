import Notification from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success, paginated } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/index.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortOrder } = parsePagination({
    ...req.query,
    limit: req.query.limit || 20,
  });
  const filter = { userId: req.user.userId };
  if (req.query.isRead !== undefined) filter.isRead = req.query.isRead;
  if (req.query.type) filter.type = req.query.type;

  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return paginated(res, items, buildPaginationMeta(page, limit, total));
});

export const unreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    userId: req.user.userId,
    isRead: false,
  });
  return success(res, { unreadCount }, undefined, 200);
});

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOne({
    _id: req.params.id,
    userId: req.user.userId,
  });
  if (!n) throw new AppError('Notification not found', 404, ERROR_CODES.NOT_FOUND);
  n.isRead = true;
  n.readAt = new Date();
  await n.save();
  return success(res, null, 'Notification marked as read', 200);
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { userId: req.user.userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return success(res, { updatedCount: result.modifiedCount }, undefined, 200);
});

export const deleteNotification = asyncHandler(async (req, res) => {
  const result = await Notification.deleteOne({
    _id: req.params.id,
    userId: req.user.userId,
  });
  if (!result.deletedCount) {
    throw new AppError('Notification not found', 404, ERROR_CODES.NOT_FOUND);
  }
  return success(res, null, 'Notification deleted successfully', 200);
});
