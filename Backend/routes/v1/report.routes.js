import { Router } from 'express';
import * as ctrl from '../../controllers/reportController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateQuery } from '../../middleware/validate.js';
import {
  monthlyReportQuerySchema,
  popPerformanceQuerySchema,
  paymentReportQuerySchema,
  coordinatorReportQuerySchema,
} from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.get(
  '/monthly',
  authorize(ROLES.COORDINATOR, ROLES.HOD),
  validateQuery(monthlyReportQuerySchema),
  ctrl.monthlyReport
);
r.get(
  '/pop-performance',
  authorize(ROLES.COORDINATOR, ROLES.HOD),
  validateQuery(popPerformanceQuerySchema),
  ctrl.popPerformance
);
r.get(
  '/payments',
  authorize(ROLES.COORDINATOR, ROLES.HOD),
  validateQuery(paymentReportQuerySchema),
  ctrl.paymentReport
);
r.get(
  '/activities',
  authorize(ROLES.COORDINATOR),
  validateQuery(coordinatorReportQuerySchema),
  ctrl.activitiesReport
);
r.get(
  '/honorarium',
  authorize(ROLES.COORDINATOR),
  validateQuery(coordinatorReportQuerySchema),
  ctrl.honorariumReport
);
r.get('/pop-summary', authorize(ROLES.POP), ctrl.popSummarySheet);

export default r;
