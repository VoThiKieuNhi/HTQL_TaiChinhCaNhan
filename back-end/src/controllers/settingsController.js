import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as service from '../services/settingsService.js';
export const get = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Cài đặt tài khoản', { settings: await service.getSettings(req.userId) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã lưu cài đặt', { settings: await service.updateSettings(req.userId, req.body) }));
