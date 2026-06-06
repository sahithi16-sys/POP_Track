import { Router } from 'express';
import * as ctrl from '../../controllers/departmentController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import {
  departmentCreateSchema,
  departmentUpdateSchema,
  departmentListQuerySchema,
} from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.get('/', validateQuery(departmentListQuerySchema), ctrl.listDepartments);
r.post('/', authorize(ROLES.COORDINATOR), validateBody(departmentCreateSchema), ctrl.createDepartment);
r.put('/:id', authorize(ROLES.COORDINATOR), validateBody(departmentUpdateSchema), ctrl.updateDepartment);

export default r;
