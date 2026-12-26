import { Router } from 'express';
import * as statisticsController from '../controllers/statisticsController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { statisticsValidator } from '../validators/statisticsValidator.js';

const router = Router();

router.use(authMiddleware);
router.use(statisticsValidator, validate);

router.get('/monthly', statisticsController.getMonthlyStatistics);
router.get('/categories', statisticsController.getCategoryStatistics);

export default router;
