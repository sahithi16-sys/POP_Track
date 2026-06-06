import { Router } from 'express';
import * as auth from '../../controllers/authController.js';
import { authenticate } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  loginSchema,
  refreshSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../../validators/schemas.js';

const r = Router();

r.post('/login', validateBody(loginSchema), auth.login);
r.post('/refresh', validateBody(refreshSchema), auth.refresh);
r.post('/logout', authenticate, auth.logout);
r.get('/me', authenticate, auth.me);
r.post('/change-password', authenticate, validateBody(changePasswordSchema), auth.changePassword);
r.post('/forgot-password', validateBody(forgotPasswordSchema), auth.forgotPassword);
r.post('/reset-password', validateBody(resetPasswordSchema), auth.resetPassword);

export default r;
