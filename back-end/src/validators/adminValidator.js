import { body, param } from 'express-validator';

export const userIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
];

export const updateUserStatusValidator = [
  body().custom(value => { if (Object.keys(value).some(key => key !== 'isActive')) throw new Error('Chỉ được cập nhật trạng thái tài khoản.'); return true; }),
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('isActive')
    .notEmpty()
    .withMessage('isActive is required')
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

export const createUserValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'user'])
    .withMessage('Role must be admin or user'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
];

export const updateUserValidator = [
  body().custom(value => { if (Object.keys(value).some(key => !['name', 'email', 'role', 'isActive'].includes(key))) throw new Error('Không được cập nhật mật khẩu hoặc trường ngoài quyền quản trị.'); return true; }),
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Name cannot exceed 100 characters'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'user'])
    .withMessage('Role must be admin or user'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  body().custom((value) => {
    const fields = ['name', 'email', 'role', 'isActive'];
    const hasUpdate = fields.some((f) => value[f] !== undefined);
    if (!hasUpdate) {
      throw new Error('At least one field is required to update');
    }
    return true;
  }),
];
