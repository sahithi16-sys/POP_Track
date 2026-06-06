import { Router } from 'express';
import * as ctrl from '../../controllers/profileController.js';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { profileUpdateSchema, profileImageSchema } from '../../validators/schemas.js';

const r = Router();

r.use(authenticate);

r.get('/', ctrl.getProfile);
r.put('/', validateBody(profileUpdateSchema), ctrl.updateProfile);
r.post('/image', validateBody(profileImageSchema), ctrl.uploadProfileImage);
r.get('/image', ctrl.getMyImage);
r.get('/image/:userId', ctrl.getUserImageById);
r.delete('/image', ctrl.deleteProfileImage);

export default r;
