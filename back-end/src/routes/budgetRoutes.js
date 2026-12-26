import express from 'express';
import { validate } from '../middleware/validate.js';
import { budgetValidator, budgetQueryValidator, budgetIdValidator, budgetUpdateValidator } from '../validators/budgetValidator.js';
// 1. Nhập chính xác tên hàm authMiddleware từ đúng file của bạn
import { authMiddleware } from '../middleware/authMiddleware.js'; 
// 2. Nhập các hàm xử lý từ budgetController.js
import { createOrUpdateBudget, getBudgets, updateBudget, deleteBudget } from '../controllers/budgetController.js';

const router = express.Router();

// 3. Áp dụng middleware authMiddleware để chặn và bảo mật các API ngân sách
router.use(authMiddleware); 

router.post('/', budgetValidator, validate, createOrUpdateBudget);
router.get('/', budgetQueryValidator, validate, getBudgets);
router.put('/:id', budgetUpdateValidator, validate, updateBudget);
router.delete('/:id', budgetIdValidator, validate, deleteBudget);

export default router;
