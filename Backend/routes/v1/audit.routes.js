import { Router } from 'express';
import * as ctrl from '../../controllers/auditLogController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import { auditLogQuerySchema } from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);
r.get('/', authorize(ROLES.COORDINATOR, ROLES.HOD), validateQuery(auditLogQuerySchema), ctrl.listAuditLogs);

export default r;
