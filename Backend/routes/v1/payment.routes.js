import { Router } from 'express';
import * as ctrl from '../../controllers/paymentController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import {
  paymentListQuerySchema,
  paymentSummaryQuerySchema,
  markPaidSchema,
  confirmReceivedSchema,
} from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.get('/summary', validateQuery(paymentSummaryQuerySchema), ctrl.paymentSummary);
r.get('/lecture/:lectureId', ctrl.getPaymentByLectureId);
r.get('/', validateQuery(paymentListQuerySchema), ctrl.listPayments);
r.get('/:id', ctrl.getPaymentById);
r.patch(
  '/:id/mark-paid',
  authorize(ROLES.COORDINATOR),
  validateBody(markPaidSchema),
  ctrl.markPaid
);
r.patch(
  '/:id/confirm-received',
  authorize(ROLES.POP),
  validateBody(confirmReceivedSchema),
  ctrl.confirmReceived
);

export default r;
