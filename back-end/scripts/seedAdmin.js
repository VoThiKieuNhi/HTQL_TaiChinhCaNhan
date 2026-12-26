import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error('ADMIN_EMAIL chưa được cấu hình hợp lệ trong back-end/.env. Không cập nhật tài khoản.');
  }
  const password = process.env.ADMIN_PASSWORD;
  if (!password || !password.trim()) {
    throw new Error('ADMIN_PASSWORD chưa được cấu hình trong back-end/.env. Không cập nhật tài khoản.');
  }
  if (password.length < 6 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD phải có ít nhất 6 ký tự và tối đa 72 byte UTF-8. Không cập nhật tài khoản.');
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const name = process.env.ADMIN_NAME || 'System Admin';

  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    existing.isActive = true;
    existing.password = password;
    await existing.save();
    console.log(`Admin updated: ${email}`);
  } else {
    await User.create({ name, email, password, role: 'admin', isActive: true });
    console.log(`Admin created: ${email}`);
  }

  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  // Never dump Mongoose errors/documents: they may contain password values.
  console.error(/^ADMIN_(EMAIL|PASSWORD)/.test(err.message) ? err.message : 'Không thể cập nhật Admin. Kiểm tra kết nối MongoDB và cấu hình tài khoản.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
