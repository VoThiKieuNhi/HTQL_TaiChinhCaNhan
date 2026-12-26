import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as controller from '../controllers/goalController.js';
import { createGoalValidator, updateGoalValidator, goalIdValidator, addFundsValidator, undoFundsValidator } from '../validators/goalValidator.js';

const router = Router();
router.use(authMiddleware);
router.get('/', controller.getGoals);
router.post('/', createGoalValidator, validate, controller.createGoal);
router.patch('/:id/undo-last-fund', undoFundsValidator, validate, controller.undoLastFund);
router.patch('/:id/add-funds', addFundsValidator, validate, controller.addFunds);
router.get('/:id', goalIdValidator, validate, controller.getGoal);
router.put('/:id', updateGoalValidator, validate, controller.updateGoal);
router.delete('/:id', goalIdValidator, validate, controller.deleteGoal);
export default router;
