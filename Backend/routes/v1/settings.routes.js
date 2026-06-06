import { Router } from 'express';
import * as ctrl from '../../controllers/settingsController.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { settingUpdateSchema } from '../../validators/schemas.js';
import { ROLES } from '../../constants/index.js';

const r = Router();

r.use(authenticate);
r.get('/', authorize(ROLES.COORDINATOR), ctrl.listSettings);
r.get('/:key', authorize(ROLES.COORDINATOR), ctrl.getSettingByKey);
r.put('/:key', authorize(ROLES.COORDINATOR), validateBody(settingUpdateSchema), ctrl.updateSetting);

export default r;
