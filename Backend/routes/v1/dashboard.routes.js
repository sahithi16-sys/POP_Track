import { Router } from 'express';
import * as ctrl from '../../controllers/dashboardController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import { dashboardQuerySchema } from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.get(
  '/coordinator',
  authorize(ROLES.COORDINATOR),
  validateQuery(dashboardQuerySchema),
  ctrl.coordinatorDashboard
);
r.get('/hod', authorize(ROLES.HOD), validateQuery(dashboardQuerySchema), ctrl.hodDashboard);
r.get('/pop', authorize(ROLES.POP), validateQuery(dashboardQuerySchema), ctrl.popDashboard);

export default r;
