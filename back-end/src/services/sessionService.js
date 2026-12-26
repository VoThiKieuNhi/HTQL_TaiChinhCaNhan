import crypto from 'node:crypto';
import AuthSession from '../models/AuthSession.js';
import User from '../models/User.js';
import { generateToken, verifyToken } from '../utils/jwt.js';
import { ApiError } from '../utils/ApiError.js';
export const hashSecret = value => crypto.createHash('sha256').update(value).digest('hex');
export const cookieName = 'pfm_refresh';
export function refreshCookie(req) {
  const raw = (req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith(cookieName + '='));
  return raw?.slice(cookieName.length + 1) || '';
}
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth' });
const setCookie = (res, secret, session) => res.cookie(cookieName, secret, { ...cookieOptions(), ...(session.remember ? { expires: session.expiresAt } : {}) });
export const clearSessionCookie = res => res.clearCookie(cookieName, cookieOptions());
export async function issueSession(userId, remember, res) {
  const user = await User.findById(userId);
  if (!user?.isActive || user.deletionRequestedAt) throw new ApiError(401, 'Tài khoản không khả dụng.');
  const secret = crypto.randomBytes(48).toString('base64url');
  const session = await AuthSession.create({ user: user.id, tokenHash: hashSecret(secret), tokenVersion: user.tokenVersion || 0, remember: remember === true, expiresAt: new Date(Date.now() + (remember === true ? 30 * 86400000 : 8 * 3600000)) });
  setCookie(res, secret, session);
  return generateToken(user.id, user.role, user.tokenVersion || 0, session.id);
}
export async function refreshSession(req, res) {
  const secret = refreshCookie(req);
  if (!secret || secret.length > 256) throw new ApiError(401, 'Phiên đăng nhập đã hết hạn.');
  const replacement = crypto.randomBytes(48).toString('base64url');
  const session = await AuthSession.findOneAndUpdate({ tokenHash: hashSecret(secret), expiresAt: { $gt: new Date() } }, { $set: { tokenHash: hashSecret(replacement) } }, { new: true });
  if (!session) throw new ApiError(401, 'Phiên đăng nhập đã hết hạn.');
  const user = await User.findById(session.user);
  if (!user?.isActive || user.deletionRequestedAt || (user.tokenVersion || 0) !== session.tokenVersion) { await session.deleteOne(); throw new ApiError(401, 'Phiên đăng nhập đã hết hạn.'); }
  setCookie(res, replacement, session);
  return { user, token: generateToken(user.id, user.role, user.tokenVersion || 0, session.id) };
}
export async function revokeSession(req, res) {
  const secret = refreshCookie(req);
  if (secret) await AuthSession.deleteOne({ tokenHash: hashSecret(secret) });
  try { const decoded = verifyToken((req.headers.authorization || '').replace(/^Bearer /, '')); if (decoded.sid) await AuthSession.deleteOne({ _id: decoded.sid, user: decoded.userId }); } catch { /* logout is idempotent */ }
  clearSessionCookie(res);
}
