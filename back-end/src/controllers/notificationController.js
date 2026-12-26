import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { ApiError } from '../utils/ApiError.js';
import * as service from '../services/notificationService.js';
export const list = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Thông báo', await service.listNotifications(req.userId, Number(req.query.page || 1))));
export const read = asyncHandler(async (req, res) => {
  if (req.body.read !== true || Object.keys(req.body).length !== 1) throw new ApiError(400, 'Dùng read: true để đánh dấu đã đọc.');
  sendSuccess(res, 200, 'Đã đọc thông báo', { notification: await service.changeNotification(req.userId, req.params.id) });
});
export const remove = asyncHandler(async (req, res) => { await service.changeNotification(req.userId, req.params.id, true); sendSuccess(res, 200, 'Đã xóa thông báo', null); });
export const readAll = asyncHandler(async (req, res) => { await service.readAllNotifications(req.userId); sendSuccess(res, 200, 'Đã đọc tất cả thông báo', null); });
