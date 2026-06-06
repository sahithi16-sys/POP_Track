import Notification from '../models/Notification.js';

export async function createNotification({
  userId,
  type,
  title,
  message,
  relatedEntityType,
  relatedEntityId,
  actionUrl,
}) {
  try {
    await Notification.create({
      userId,
      type,
      title,
      message,
      relatedEntityType,
      relatedEntityId,
      actionUrl,
      isRead: false,
      createdAt: new Date(),
    });
  } catch (e) {
    console.error('Notification create failed:', e.message);
  }
}
