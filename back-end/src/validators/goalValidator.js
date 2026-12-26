import { body, param } from 'express-validator';

export const goalIdValidator = [param('id').isMongoId().withMessage('Mã mục tiêu không hợp lệ')];
const fields = (update = false) => [
  body('priority').optional().isBoolean({ strict: true }).withMessage('Ưu tiên phải là boolean'),
  body('description').optional().isString().bail().trim().isLength({ max: 500 }).withMessage('Mô tả tối đa 500 ký tự'),
  (update ? body('name').optional() : body('name')).isString().bail().trim().notEmpty().isLength({ max: 100 }).withMessage('Tên mục tiêu từ 1 đến 100 ký tự'),
  (update ? body('targetAmount').optional() : body('targetAmount')).isFloat({ min: 0.01, max: Number.MAX_SAFE_INTEGER }).withMessage('Số tiền mục tiêu phải lớn hơn 0'),
  body('currentAmount').optional().isFloat({ min: 0, max: Number.MAX_SAFE_INTEGER }).withMessage('Số tiền đã tiết kiệm không được âm'),
  body('deadline').optional({ values: 'null' }).isISO8601({ strict: true }).withMessage('Hạn hoàn thành không hợp lệ'),
];
export const createGoalValidator = fields();
export const updateGoalValidator = [
  ...goalIdValidator, ...fields(true),
  body().custom((value) => {
    if (!['name', 'description', 'targetAmount', 'currentAmount', 'deadline', 'priority'].some((key) => value[key] !== undefined)) throw new Error('Chưa có thông tin cần cập nhật');
    return true;
  }),
];

export const addFundsValidator = [
  ...goalIdValidator,
  body('amount').isFloat({ min: 0.01, max: Number.MAX_SAFE_INTEGER }).withMessage('Số tiền thêm phải lớn hơn 0').toFloat(),
  body('date').isISO8601({ strict: true }).withMessage('Ngày thêm tiền không hợp lệ'),
  body('note').optional().isString().bail().trim().isLength({ max: 500 }).withMessage('Ghi chú tối đa 500 ký tự'),
];

export const undoFundsValidator = [...goalIdValidator, body('fundingId').isMongoId().withMessage('Khoản đóng góp không hợp lệ')];
