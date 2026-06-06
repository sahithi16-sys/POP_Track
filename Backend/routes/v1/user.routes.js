import { Router } from 'express';
import * as ctrl from '../../controllers/userController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import {
  createUserSchema,
  updateUserSchema,
  userListQuerySchema,
  popsQuerySchema,
} from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);

r.get(
  '/pops',
  authorize(ROLES.COORDINATOR, ROLES.HOD),
  validateQuery(popsQuerySchema),
  ctrl.listPOPs
);

r.post('/', authorize(ROLES.COORDINATOR), validateBody(createUserSchema), ctrl.createUser);
r.get('/', authorize(ROLES.COORDINATOR), validateQuery(userListQuerySchema), ctrl.listUsers);
r.get('/:id', authorize(ROLES.COORDINATOR), ctrl.getUserById);
r.put('/:id', authorize(ROLES.COORDINATOR), validateBody(updateUserSchema), ctrl.updateUser);
r.patch('/:id/activate', authorize(ROLES.COORDINATOR), ctrl.activateUser);
r.patch('/:id/deactivate', authorize(ROLES.COORDINATOR), ctrl.deactivateUser);
r.post('/:id/reset-password', authorize(ROLES.COORDINATOR), ctrl.resetUserPassword);

export default r;
