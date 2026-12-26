import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as accountAuth from '../controllers/accountAuthController.js';
import {
  registerValidator,
  loginValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';

const router = Router();

router.post(
  '/register',
  registerValidator,
  validate,
  authController.register
);

router.post('/login', loginValidator, validate, authController.login);
router.post('/google', authController.google);
router.post('/password-resets', accountAuth.forgot);
router.post('/password-resets/verify', accountAuth.verify);
router.post('/password-resets/complete', accountAuth.reset);
router.post('/refresh', accountAuth.refresh);
router.post('/logout', accountAuth.logout);
router.post('/email-changes', authMiddleware, accountAuth.requestEmail);
router.post('/email-changes/verify', authMiddleware, accountAuth.verifyEmail);

router.get('/profile', authMiddleware, authController.getProfile);

router.put(
  '/profile',
  authMiddleware,
  updateProfileValidator,
  validate,
  authController.updateProfile
);

export default router;

