import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { remove } from '../controllers/accountController.js';
const router = Router();
router.use(authMiddleware);
router.delete('/me', remove);
export default router;
