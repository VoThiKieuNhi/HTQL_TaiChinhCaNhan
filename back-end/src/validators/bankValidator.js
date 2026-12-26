import { body, param } from 'express-validator';
export const bankId = [param('id').isMongoId().withMessage('Mã liên kết không hợp lệ')];
export const bankEventId = [...bankId, param('eventId').isMongoId().withMessage('Mã giao dịch không hợp lệ')];
export const createBank = [body('bank').isString().trim().isLength({min:1,max:100}), body('accountName').isString().trim().isLength({min:1,max:100}), body('accountNumber').isString().trim().matches(/^[0-9]{4,50}$/)];
export const reviewEvent = [...bankEventId, body('action').isIn(['import','internal','ignored']), body('category').if(body('action').equals('import')).isMongoId(), body('confirmExternal').if(body('action').equals('import')).custom(value => value === true).withMessage('Cần xác nhận không phải chuyển khoản nội bộ')];
