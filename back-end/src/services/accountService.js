import BankConnection from '../models/BankConnection.js';
import BankEvent from '../models/BankEvent.js';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import FinancialGoal from '../models/FinancialGoal.js';
import AccountSettings from '../models/AccountSettings.js';
import Notification from '../models/Notification.js';
import AuthSession from '../models/AuthSession.js';
import EmailChallenge from '../models/EmailChallenge.js';
import { ApiError } from '../utils/ApiError.js';

// Serialize authenticated work per account, including background reconciliation.
// The durable tombstone below makes interrupted deletions resumable on standalone MongoDB.
const queues = new Map();
export async function lockAccount(id) {
  const key = String(id);
  const previous = queues.get(key) || Promise.resolve();
  let release;
  const current = new Promise(resolve => { release = resolve; });
  queues.set(key, current);
  await previous;
  return () => { release(); if (queues.get(key) === current) queues.delete(key); };
}
export async function purgeAccount(id) {
  if (!await User.exists({ _id: id, deletionRequestedAt: { $ne: null } })) return;
  // Every step is owner-scoped and idempotent. Delete identity last; failure leaves
  // the account blocked and the durable deletion request available to the retry worker.
  await Transaction.deleteMany({ user: id });
  await BankEvent.deleteMany({ user: id });
  await BankConnection.deleteMany({ user: id });
  await Budget.deleteMany({ userId: id });
  await FinancialGoal.deleteMany({ user: id });
  await Category.deleteMany({ user: id });
  await AccountSettings.deleteMany({ user: id });
  await Notification.deleteMany({ user: id });
  await AuthSession.deleteMany({ user: id });
  await EmailChallenge.deleteMany({ user: id });
  await User.deleteOne({ _id: id, deletionRequestedAt: { $ne: null } });
}
export async function deleteAccount(id, body) {
  if (body?.confirmation !== 'XÓA') throw new ApiError(400, 'Vui lòng nhập chính xác XÓA để xác nhận.');
  const user = await User.findById(id).select('+password');
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản.');
  if (user.role === 'admin') throw new ApiError(403, 'Tài khoản quản trị cần được quản lý bởi quản trị viên khác.');
  if (user.password) {
    if (typeof body.currentPassword !== 'string' || !await user.comparePassword(body.currentPassword)) throw new ApiError(400, 'Mật khẩu hiện tại không đúng.');
  } else {
    if (!process.env.GOOGLE_CLIENT_ID) throw new ApiError(503, 'Chưa cấu hình xác thực Google.');
    let payload;
    try {
      if (typeof body.credential !== 'string' || body.credential.length > 16384) throw new Error();
      const ticket = await new OAuth2Client().verifyIdToken({ idToken: body.credential, audience: process.env.GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch { throw new ApiError(400, 'Xác thực Google không hợp lệ. Vui lòng xác thực lại.'); }
    if (!payload?.email_verified || payload.sub !== user.googleId || !payload.iat || Math.abs(Date.now() / 1000 - payload.iat) > 300) throw new ApiError(400, 'Hãy xác thực lại đúng tài khoản Google trong vòng 5 phút.');
  }
  await User.updateOne({ _id: id }, { $set: { deletionRequestedAt: new Date() } });
  try { await purgeAccount(id); }
  catch { throw new ApiError(503, 'Đã ghi nhận yêu cầu xóa và khóa truy cập tài khoản. Hệ thống sẽ tiếp tục dọn dữ liệu; bạn không cần gửi lại yêu cầu.'); }
}
export async function resumeAccountDeletions() {
  const pending = await User.find({ deletionRequestedAt: { $ne: null } }).select('_id');
  for (const user of pending) {
    const release = await lockAccount(user.id);
    try { await purgeAccount(user.id); } finally { release(); }
  }
}
