import { verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import User from '../models/User.js';
import AuthSession from '../models/AuthSession.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { lockAccount } from '../services/accountService.js';
import { evaluateNotifications } from '../services/notificationService.js';

export const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Access denied. No token provided');
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const release = await lockAccount(decoded.userId);
  let released = false;
  const finish = async () => {
    if (released) return;
    released = true;
    try {
      if (res.statusCode < 400 && /\/api\/(transactions|budgets|goals)/.test(req.originalUrl) && !['GET', 'HEAD'].includes(req.method)) await evaluateNotifications(decoded.userId);
    } catch { console.error('Notification reconciliation failed; it will retry on the next notification request.'); }
    finally { release(); }
  };
  res.once('finish', finish);
  res.once('close', finish);
  const user = await User.findById(decoded.userId);

  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  if (user.deletionRequestedAt) throw new ApiError(401, 'Tài khoản đang được xóa.');
  if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) throw new ApiError(401, 'Phiên đăng nhập đã bị thu hồi.');
  if (decoded.sid && !await AuthSession.exists({ _id: decoded.sid, user: user._id, tokenVersion: user.tokenVersion || 0, expiresAt: { $gt: new Date() } })) throw new ApiError(401, 'Phiên đăng nhập đã hết hạn hoặc đã đăng xuất.');

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  req.user = user;
  req.userId = user._id.toString();
  req.userRole = user.role;

  next();
});
