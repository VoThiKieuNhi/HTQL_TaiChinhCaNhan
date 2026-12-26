import { body, query, param } from 'express-validator';

export const budgetQueryValidator = [
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Tháng từ 1 đến 12'),
  query('year').optional().isInt({ min: 1900, max: 9999 }).withMessage('Năm không hợp lệ'),
];
export const budgetValidator = [
  body('categoryId').optional({ values: 'falsy' }).isMongoId().withMessage('Mã danh mục không hợp lệ'),
  body('amountLimit').isFloat({ min: 0.01, max: Number.MAX_SAFE_INTEGER }).withMessage('Hạn mức phải lớn hơn 0'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Tháng từ 1 đến 12'),
  body('year').isInt({ min: 1900, max: 9999 }).withMessage('Năm không hợp lệ'),
];

export const budgetIdValidator = [param('id').isMongoId().withMessage('Mã ngân sách không hợp lệ')];
export const budgetUpdateValidator = [...budgetIdValidator, body('amountLimit').isFloat({ min: 0.01, max: Number.MAX_SAFE_INTEGER }).withMessage('Hạn mức phải lớn hơn 0')];
