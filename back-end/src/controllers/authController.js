import * as authService from '../services/authService.js';
import { googleLogin } from '../services/googleAuthService.js';
import { sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { issueSession, revokeSession } from '../services/sessionService.js';

export const google = asyncHandler(async (req, res) => {
  res.set('X-Google-Auth-Diagnostic', 'v2');
  const result = await googleLogin(req.body?.credential, req.body?.currentPassword, req.ip, req.get('X-Google-Auth-Source') === 'gis-callback');
  await revokeSession(req, res);
  result.token = await issueSession(result.user.id, req.body.rememberMe === true, res);
  console.info('[GOOGLE-AUTH-DIAG v2] session', JSON.stringify({ issued: true }));
  sendSuccess(res, 200, 'Google login successful', result);
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const result = await authService.registerUser({
    name,
    email,
    password,
  });
  await revokeSession(req, res);
  result.token = await issueSession(result.user.id, req.body.rememberMe === true, res);

  sendSuccess(res, 201, 'User registered successfully', result);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await authService.loginUser({ email, password });
  await revokeSession(req, res);
  result.token = await issueSession(result.user.id, req.body.rememberMe === true, res);

  sendSuccess(res, 200, 'Login successful', result);
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.userId);

  sendSuccess(res, 200, 'Profile retrieved successfully', { user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.userId, req.body);
  const token = req.body.newPassword ? await issueSession(req.userId, false, res) : undefined;
  sendSuccess(res, 200, user.pendingEmail ? 'Đã lưu hồ sơ. Email mới cần xác minh cả hai hộp thư.' : 'Đã cập nhật hồ sơ.', { user, ...(token ? { token } : {}) });
});
