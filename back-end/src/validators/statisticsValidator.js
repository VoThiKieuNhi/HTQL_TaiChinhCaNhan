import { query } from 'express-validator';
export const statisticsValidator = [
  query('year').optional().isInt({ min: 1900, max: 9999 }).withMessage('Năm không hợp lệ'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Tháng không hợp lệ'),
  query('month').optional().custom((value, { req }) => { if (!req.query.year) throw new Error('Vui lòng chọn năm'); return true; }),
  query('type').optional().isIn(['income', 'expense']).withMessage('Loại giao dịch không hợp lệ'),
];
