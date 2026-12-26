import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { deleteAccount } from '../services/accountService.js';
export const remove = asyncHandler(async (req, res) => {
  await deleteAccount(req.userId, req.body);
  sendSuccess(res, 200, 'Đã xóa tài khoản và dữ liệu liên quan.', null);
});
