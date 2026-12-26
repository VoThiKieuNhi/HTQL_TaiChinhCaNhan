import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import * as service from '../services/emailChallengeService.js';
import * as sessions from '../services/sessionService.js';
import { formatUserResponse } from '../services/authService.js';
export const forgot = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Nếu email đủ điều kiện, bạn sẽ nhận được hướng dẫn khôi phục. Với tài khoản Google, hãy sử dụng khôi phục của Google.', await service.requestPasswordReset(req.body?.email, req.ip)));
export const verify = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Đã xác thực OTP', await service.verifyResetCode(req.body?.challengeId, req.body?.code, req.ip)));
export const reset = asyncHandler(async (req, res) => { await service.resetPassword(req.body || {}); sessions.clearSessionCookie(res); sendSuccess(res, 200, 'Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.', null); });
export const requestEmail = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Hãy xác minh cả email hiện tại và email mới.', await service.requestEmailChange(req.userId, req.body?.email, req.ip)));
export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await service.verifyEmailChange(req.userId, req.body || {}, req.ip);
  const token = await sessions.issueSession(user.id, false, res);
  sendSuccess(res, 200, 'Đã xác minh và thay đổi email.', { user: formatUserResponse(user), token });
});
export const refresh = asyncHandler(async (req, res) => { const result = await sessions.refreshSession(req, res); sendSuccess(res, 200, 'Đã làm mới phiên', { user: formatUserResponse(result.user), token: result.token }); });
export const logout = asyncHandler(async (req, res) => { await sessions.revokeSession(req, res); sendSuccess(res, 200, 'Đã đăng xuất', null); });
