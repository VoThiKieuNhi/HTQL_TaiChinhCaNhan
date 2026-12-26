import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateToken } from '../utils/jwt.js';
import { formatUserResponse } from './authService.js';
import { limitRequests } from './emailChallengeService.js';

const client = new OAuth2Client();
const logGoogleStep = (step, details = {}) => console.info('[GOOGLE-AUTH-DIAG v2]', step, JSON.stringify(details));

// Claims are untrusted here. These booleans are diagnostics only; authorization
// still requires verifyIdToken, and no raw credential or claims are logged.
function inspectCredential(credential, audience) {
  try {
    const parts = credential.split('.');
    if (parts.length !== 3) return { jwtFormat: false };
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const now = Date.now() / 1000;
    return {
      jwtFormat: true,
      expectedAlgorithm: header.alg === 'RS256',
      audienceMatches: claims.aud === audience,
      issuerMatches: ['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss),
      timeClaimsPresent: Number.isFinite(claims.iat) && Number.isFinite(claims.exp),
      notExpired: Number.isFinite(claims.exp) && claims.exp >= now,
      notIssuedInFuture: Number.isFinite(claims.iat) && claims.iat <= now + 300,
    };
  } catch { return { jwtFormat: false }; }
}
const googleNetworkErrors = new Set([
  'EACCES', 'EPERM', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET',
  'ECONNABORTED', 'ENETUNREACH', 'EHOSTUNREACH', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'CERT_HAS_EXPIRED', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'ERR_TLS_CERT_ALTNAME_INVALID',
]);
// The library's raw error messages can include the token or its claims. Log only
// a fixed category, never the error itself, so deployment issues can be diagnosed safely.
function verificationFailureCategory(error) {
  const message = typeof error?.message === 'string' ? error.message : '';
  if (message.startsWith('Wrong recipient')) return 'audience';
  if (message.startsWith('Invalid issuer')) return 'issuer';
  if (message.startsWith('Token used too early')) return 'not-yet-valid';
  if (message.startsWith('Token used too late')) return 'expired';
  if (message.startsWith('Invalid token signature') || message.startsWith('No pem found')) return 'signature-or-key';
  return 'invalid-token';
}

export async function googleLogin(credential, currentPassword, ip = '', fromGisCallback = false) {
  logGoogleStep('request', { fromGisCallback, credentialPresent: typeof credential === 'string' && !!credential.trim() });
  if (typeof credential !== 'string' || !credential.trim() || credential.length > 16384) {
    throw new ApiError(401, 'Thông tin đăng nhập Google không hợp lệ.');
  }
  const audience = process.env.GOOGLE_CLIENT_ID?.trim();
  logGoogleStep('configuration', { clientIdPresent: Boolean(audience) });
  if (!audience) throw new ApiError(503, 'Đăng nhập Google chưa được cấu hình.');
  logGoogleStep('unverified-claims', inspectCredential(credential, audience));
  let payload;
  try {
    await client.getFederatedSignonCertsAsync();
    logGoogleStep('google-certificates', { available: true });
    const ticket = await client.verifyIdToken({ idToken: credential, audience });
    payload = ticket.getPayload();
    logGoogleStep('verification', { signatureAudienceIssuerTimeValid: true, emailVerified: payload?.email_verified === true });
  } catch (error) {
    if (googleNetworkErrors.has(error?.code) || googleNetworkErrors.has(error?.cause?.code) || error?.response?.status >= 500) {
      logGoogleStep('verification-failed', { category: 'google-network' });
      console.warn('Không thể lấy chứng thư Google để xác minh đăng nhập.');
      throw new ApiError(503, 'Không thể kết nối Google để xác minh đăng nhập. Vui lòng thử lại sau.');
    }
    logGoogleStep('verification-failed', { category: verificationFailureCategory(error) });
    throw new ApiError(401, 'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.');
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new ApiError(401, 'Google chưa xác minh địa chỉ email này.');
  }
  const email = payload.email.trim().toLowerCase();
  // Never reassign an existing Google identity when its email changes.
  let user = await User.findOne({ googleId: payload.sub });
  if (!user) user = await User.findOne({ email });
  if (!user) {
    logGoogleStep('account', { action: 'create' });
    try {
      user = await User.create({
        name: (payload.name || email.split('@')[0]).slice(0, 100),
        email, googleId: payload.sub, avatar: payload.picture || null,
        provider: 'google', role: 'user', emailVerified: true,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      user = await User.findOne({ googleId: payload.sub }) || await User.findOne({ email });
      if (!user) throw new ApiError(409, 'Vui lòng thử đăng nhập lại.');
    }
  }
  if (user) logGoogleStep('account', { accountAvailable: true, active: Boolean(user.isActive), administrator: user.role === 'admin' });
  if (user.deletionRequestedAt) throw new ApiError(403, 'Tài khoản đang được xóa.');
  if (!user.isActive) throw new ApiError(403, 'Tài khoản đã bị vô hiệu hóa.');
  if (user.role === 'admin') throw new ApiError(403, 'Vui lòng đăng nhập tại trang Admin bằng mật khẩu.');
  if (user.googleId && user.googleId !== payload.sub) {
    throw new ApiError(409, 'Email này đã liên kết với tài khoản Google khác.');
  }
  if (!user.googleId) {
    // Google is authoritative for Gmail and verified Workspace emails only.
    // A third-party verified email alone is insufficient to take over a local account.
    let passwordFilter = {};
    if (!email.endsWith('@gmail.com') && !payload.hd) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        const error = new ApiError(409, 'Email này đã có tài khoản. Vui lòng xác nhận mật khẩu hiện tại để liên kết Google.');
        error.publicCode = 'GOOGLE_LINK_PASSWORD_REQUIRED';
        throw error;
      }
      await limitRequests(`google-link-user:${user.id}`, 5);
      await limitRequests(`google-link-ip:${ip}`, 30);
      const localUser = await User.findOne({ _id: user._id, email, isActive: true, role: 'user', deletionRequestedAt: null }).select('+password');
      if (!localUser || !await localUser.comparePassword(currentPassword)) {
        throw new ApiError(401, 'Mật khẩu hiện tại không đúng. Vui lòng thử lại.');
      }
      passwordFilter = { password: localUser.password };
    }
    try { user = await User.findOneAndUpdate(
      { _id: user._id, email, googleId: null, isActive: true, role: 'user', deletionRequestedAt: null, ...passwordFilter },
      { $set: { googleId: payload.sub, emailVerified: true, ...(!user.avatar && payload.picture ? { avatar: payload.picture } : {}) } },
      { new: true, runValidators: true },
    ); } catch (error) {
      if (error.code === 11000) throw new ApiError(409, 'Tài khoản Google này đã được liên kết. Vui lòng đăng nhập lại.');
      throw error;
    }
    if (!user) throw new ApiError(409, 'Thông tin tài khoản đã thay đổi. Vui lòng thử lại.');
  }
  return { user: formatUserResponse(user), token: generateToken(user._id.toString(), user.role) };
}

