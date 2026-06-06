import { Router } from 'express';
import * as ctrl from '../../controllers/notificationController.js';
import { authenticate } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import { notificationListQuerySchema } from '../../validators/schemas.js';

const r = Router();

r.use(authenticate);

r.get('/unread-count', ctrl.unreadCount);
r.patch('/read-all', ctrl.markAllRead);
r.get('/', validateQuery(notificationListQuerySchema), ctrl.listNotifications);
r.patch('/:id/read', ctrl.markRead);
r.delete('/:id', ctrl.deleteNotification);

export default r;
