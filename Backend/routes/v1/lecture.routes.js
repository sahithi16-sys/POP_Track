import { Router } from 'express';
import * as ctrl from '../../controllers/lectureController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import {
  createLectureSchema,
  updateLectureSchema,
  completeLectureSchema,
  cancelLectureSchema,
  lectureListQuerySchema,
} from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.post('/', authorize(ROLES.COORDINATOR), validateBody(createLectureSchema), ctrl.createLecture);
r.get('/', validateQuery(lectureListQuerySchema), ctrl.listLectures);
r.get('/:id', ctrl.getLectureById);
r.put('/:id', validateBody(updateLectureSchema), ctrl.updateLecture);
r.patch(
  '/:id/complete',
  authorize(ROLES.POP),
  validateBody(completeLectureSchema),
  ctrl.completeLecture
);
r.patch(
  '/:id/cancel',
  authorize(ROLES.COORDINATOR),
  validateBody(cancelLectureSchema),
  ctrl.cancelLecture
);
r.delete('/:id', authorize(ROLES.COORDINATOR), ctrl.deleteDraftLecture);

export default r;
