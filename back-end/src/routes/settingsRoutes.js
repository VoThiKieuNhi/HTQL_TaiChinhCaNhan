import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import * as controller from '../controllers/settingsController.js';
const router = Router();
router.use(authMiddleware);
router.get('/', controller.get);
router.patch('/', controller.update);
export default router;
