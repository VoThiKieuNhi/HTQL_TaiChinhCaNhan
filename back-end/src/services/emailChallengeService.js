import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import EmailChallenge from '../models/EmailChallenge.js';
import AuthRateLimit from '../models/AuthRateLimit.js';
import AuthSession from '../models/AuthSession.js';
import { ApiError } from '../utils/ApiError.js';
import { createMailTransport, sendAccountMail, verifyMailTransport } from './mailService.js';
import { hashSecret } from './sessionService.js';

const normalize = value => {
  if (typeof value !== 'string' || value.length > 254 || !/^\S+@\S+\.\S+$/.test(value.trim())) throw new ApiError(400, 'Email không hợp lệ.');
  return value.trim().toLowerCase();
};
const codeHash = (id, code) => crypto.createHmac('sha256', process.env.OTP_PEPPER || process.env.JWT_SECRET).update(`${id}:${code}`).digest('hex');
const matchesCode = (expected, id, value) => {
  if (typeof value !== 'string' || !/^\d{6}$/.test(value) || typeof expected !== 'string' || !/^[a-f0-9]{64}$/.test(expected)) return false;
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(codeHash(id, value), 'hex'));
};
const code = () => crypto.randomInt(0, 1000000).toString().padStart(6, '0');
const invalid = () => new ApiError(400, 'Mã xác minh không đúng, đã hết hạn hoặc đã được sử dụng.');
export async function limitRequests(key, max = 5, windowMs = 3600000) {
  const now = Date.now(), _id = hashSecret(key) + ':' + Math.floor(now / windowMs);
  let item;
  try { item = await AuthRateLimit.findOneAndUpdate({ _id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(now + windowMs * 2) } }, { upsert: true, new: true }); }
  catch (error) { if (error.code !== 11000) throw error; item = await AuthRateLimit.findOneAndUpdate({ _id }, { $inc: { count: 1 } }, { new: true }); }
  if (item.count > max) throw new ApiError(429, 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau.');
}
async function limitSend(email, ip) {
  await limitRequests(`send-ip:${ip}`, 20);
  await limitRequests(`send-email:${email}`, 5);
  // A rolling 60-second gate, not a fixed minute window.
  const _id = 'cooldown:' + hashSecret(email);
  try {
    await AuthRateLimit.findOneAndUpdate({ _id, expiresAt: { $lte: new Date() } }, { $set: { count: 1, expiresAt: new Date(Date.now() + 60000) } }, { upsert: true });
  } catch (error) { if (error.code === 11000) throw new ApiError(429, 'Vui lòng chờ 60 giây trước khi gửi lại mã.'); throw error; }
}
export async function requestPasswordReset(email, ip) {
  email = normalize(email);
  const transport = await createMailTransport();
  await limitSend(email, ip);
  await verifyMailTransport(transport);
  const id = crypto.randomBytes(24).toString('hex');
  const user = await User.findOne({ email, isActive: true, deletionRequestedAt: null }).select('+password');
  if (user?.password) {
    const otp = code();
    await EmailChallenge.updateMany({ user: user.id, purpose: 'reset', consumedAt: null }, { $set: { consumedAt: new Date(), grantHash: null } });
    await EmailChallenge.create({ _id: id, user: user.id, purpose: 'reset', email, originalEmail: email, codeHash: codeHash(id, otp), tokenVersion: user.tokenVersion || 0, expiresAt: new Date(Date.now() + 300000), cleanupAt: new Date(Date.now() + 86400000) });
    const html = `<div style="background:#f4f8ff;padding:32px 16px;font-family:Arial,sans-serif;color:#1e293b"><div style="max-width:480px;margin:auto;background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:32px"><p style="color:#2563eb;font-size:20px;font-weight:700;margin:0 0 24px">Ví Của Tôi</p><h1 style="font-size:22px;margin:0 0 16px">Khôi phục mật khẩu</h1><p style="line-height:1.6">Sử dụng mã sau để xác minh yêu cầu đặt lại mật khẩu của bạn:</p><p style="background:#eff6ff;border-radius:14px;padding:20px;text-align:center;color:#1d4ed8;font-size:32px;letter-spacing:8px;font-weight:700">${otp}</p><p style="line-height:1.6">Mã có hiệu lực trong <strong>5 phút</strong> và chỉ dùng một lần. Vui lòng không chia sẻ mã này.</p><p style="color:#64748b;font-size:13px;line-height:1.6">Nếu bạn không yêu cầu khôi phục mật khẩu, hãy bỏ qua email này.</p></div></div>`;
    try { await sendAccountMail(email, 'Ví Của Tôi – Mã khôi phục mật khẩu', `Mã OTP của bạn: ${otp}\nMã có hiệu lực 5 phút, chỉ dùng một lần. Không chia sẻ mã này. Nếu bạn không yêu cầu, hãy bỏ qua email này.`, html); }
    catch { await EmailChallenge.deleteOne({ _id: id }); console.error('Không gửi được email khôi phục; kiểm tra cấu hình SMTP.'); }
  } else if (user) {
    try { await sendAccountMail(email, 'Ví Của Tôi – Khôi phục đăng nhập', 'Tài khoản này đăng nhập bằng Google, không có mật khẩu riêng tại Ví Của Tôi. Hãy chọn Đăng nhập với Google hoặc khôi phục tài khoản tại https://accounts.google.com/signin/recovery .'); }
    catch { console.error('Không gửi được email hướng dẫn Google; kiểm tra cấu hình SMTP.'); }
  }
  return { challengeId: id, expiresIn: 300, resendAfter: 60 };
}
async function attempt(id, purpose, ip, user) {
  if (typeof id !== 'string' || !/^[a-f0-9]{48}$/.test(id)) throw invalid();
  await limitRequests(`verify:${ip}`, 50);
  const challenge = await EmailChallenge.findOneAndUpdate({ _id: id, purpose, ...(user ? { user } : {}), consumedAt: null, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { new: true });
  if (!challenge) throw invalid();
  return challenge;
}
export async function verifyResetCode(id, otp, ip) {
  const challenge = await attempt(id, 'reset', ip);
  if (!matchesCode(challenge.codeHash, id, otp)) throw invalid();
  const grant = crypto.randomBytes(32).toString('base64url');
  const claimed = await EmailChallenge.findOneAndUpdate({ _id: id, consumedAt: null, expiresAt: { $gt: new Date() } }, { $set: { consumedAt: new Date(), grantHash: hashSecret(grant), grantExpiresAt: new Date(Date.now() + 300000) } });
  if (!claimed) throw invalid();
  return { resetToken: grant, expiresIn: 300 };
}
export async function resetPassword({ resetToken, newPassword, confirmPassword }) {
  if (typeof newPassword !== 'string' || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72 || newPassword !== confirmPassword) throw new ApiError(400, 'Mật khẩu cần ít nhất 8 ký tự, tối đa 72 byte và khớp với xác nhận.');
  if (typeof resetToken !== 'string' || resetToken.length > 128) throw invalid();
  const challenge = await EmailChallenge.findOneAndUpdate({ purpose: 'reset', grantHash: hashSecret(resetToken), grantExpiresAt: { $gt: new Date() } }, { $set: { grantHash: null } }, { new: false });
  if (!challenge) throw invalid();
  const version = challenge.tokenVersion === 0 ? { $in: [0, null] } : challenge.tokenVersion;
  const result = await User.updateOne({ _id: challenge.user, email: challenge.originalEmail, tokenVersion: version, isActive: true, deletionRequestedAt: null }, { $set: { password: await bcrypt.hash(newPassword, 10), emailVerified: true }, $inc: { tokenVersion: 1 } });
  if (!result.modifiedCount) throw invalid();
  await AuthSession.deleteMany({ user: challenge.user });
  await EmailChallenge.updateMany({ user: challenge.user }, { $set: { consumedAt: new Date(), grantHash: null } });
}
export async function requestEmailChange(userId, newEmail, ip = `account:${userId}`) {
  newEmail = normalize(newEmail);
  const user = await User.findById(userId);
  if (!user || user.deletionRequestedAt) throw new ApiError(404, 'Không tìm thấy tài khoản.');
  if (newEmail === user.email) return null;
  if (await User.exists({ email: newEmail, _id: { $ne: userId } })) throw new ApiError(409, 'Email đã được sử dụng.');
  await createMailTransport();
  await limitSend(user.email, ip);
  const id = crypto.randomBytes(24).toString('hex'), oldOtp = code(), newOtp = code();
  await EmailChallenge.create({ _id: id, user: userId, purpose: 'email-change', email: newEmail, originalEmail: user.email, codeHash: codeHash(id, newOtp), oldCodeHash: codeHash(id, oldOtp), expiresAt: new Date(Date.now() + 300000), cleanupAt: new Date(Date.now() + 86400000) });
  try {
    await sendAccountMail(user.email, 'Ví Của Tôi – Xác nhận đổi email', `Có yêu cầu đổi email tài khoản sang ${newEmail}.\nMã xác nhận từ email hiện tại: ${oldOtp}\nHiệu lực 5 phút. Không chia sẻ mã. Nếu bạn không yêu cầu, không cung cấp mã này cho bất kỳ ai, kể cả quản trị viên.`);
    await sendAccountMail(newEmail, 'Ví Của Tôi – Xác minh email mới', `Mã xác minh email mới: ${newOtp}\nHiệu lực 5 phút. Bạn cần cả mã từ email cũ và email mới để hoàn tất.`);
  } catch (error) { await EmailChallenge.deleteOne({ _id: id }); throw error; }
  await User.updateOne({ _id: userId, email: user.email }, { $set: { pendingEmail: newEmail, emailChangeId: id } });
  return { challengeId: id, pendingEmail: newEmail, expiresIn: 300, resendAfter: 60 };
}
export async function verifyEmailChange(userId, { challengeId, oldCode, newCode }, ip) {
  const challenge = await attempt(challengeId, 'email-change', ip, userId);
  if (!matchesCode(challenge.oldCodeHash, challengeId, oldCode) || !matchesCode(challenge.codeHash, challengeId, newCode)) throw invalid();
  const claimed = await EmailChallenge.updateOne({ _id: challengeId, consumedAt: null }, { $set: { consumedAt: new Date() } });
  if (!claimed.modifiedCount) throw invalid();
  try {
    const result = await User.updateOne({ _id: userId, emailChangeId: challengeId, email: challenge.originalEmail }, { $set: { email: challenge.email, emailVerified: true, pendingEmail: null, emailChangeId: null }, $inc: { tokenVersion: 1 } });
    if (!result.modifiedCount) throw invalid();
  } catch (error) { if (error.code === 11000) throw new ApiError(409, 'Email đã được sử dụng. Vui lòng yêu cầu mã mới.'); throw error; }
  await AuthSession.deleteMany({ user: userId });
  return User.findById(userId);
}
