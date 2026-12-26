import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import User from '../src/models/User.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const report = (label, passed) => {
  console.log(`${passed ? 'PASS' : 'FAIL'}: ${label}`);
  if (!passed) process.exitCode = 1;
};
try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  report('ADMIN_EMAIL đã cấu hình (không hiển thị giá trị)', Boolean(email));
  const configured = typeof password === 'string' && password.trim().length > 0;
  report('ADMIN_PASSWORD đã cấu hình (không hiển thị giá trị)', configured);
  // Disable automatic schema/index writes: this command is strictly read-only.
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000, autoIndex: false, autoCreate: false });
  report('Kết nối MongoDB', true);
  const user = email ? await User.findOne({ email }).select('+password') : null;
  report('Tài khoản Admin đã cấu hình tồn tại', Boolean(user));
  if (user) {
    report('role === admin', user.role === 'admin');
    report('isActive === true', user.isActive === true);
    report('Có mật khẩu bcrypt', typeof user.password === 'string' && /^\$2[aby]\$/.test(user.password));
    report('ADMIN_PASSWORD khớp mật khẩu lưu trong MongoDB', configured && await user.comparePassword(password));
  }
} catch {
  console.error('FAIL: Không thể hoàn tất kiểm tra. Kiểm tra cấu hình và kết nối MongoDB.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
