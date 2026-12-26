import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateToken } from '../utils/jwt.js';
import { validatedProfile } from './profileService.js';
import { requestEmailChange } from './emailChallengeService.js';
import AuthSession from '../models/AuthSession.js';

export const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
  avatar: user.avatar ?? null,
  provider: user.provider ?? 'local',
  birthday: user.birthday ? user.birthday.toISOString().slice(0, 10) : '',
  phone: user.phone || '', address: user.address || '', occupation: user.occupation || '',
  estimatedIncome: user.estimatedIncome ?? null,
  emailVerified: user.emailVerified || false,
  pendingEmail: user.pendingEmail || null, emailChangeId: user.emailChangeId || null,
});

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(400, 'Email already registered');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'user',
  });

  const token = generateToken(user._id.toString(), user.role);

  return {
    user: formatUserResponse(user),
    token,
  };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.deletionRequestedAt) throw new ApiError(403, 'Tài khoản đang được xóa.');
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id.toString(), user.role);

  return {
    user: formatUserResponse(user),
    token,
  };
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return formatUserResponse(user);
};

export const updateUserProfile = async (
  userId,
  { name, email, currentPassword, newPassword, ...profile }
) => {
  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name !== undefined) {
    user.name = name.trim();
  }

  const validatedFields = await validatedProfile(profile);
  if (newPassword) {
    if (!user.password) throw new ApiError(400, 'Tài khoản này đăng nhập bằng Google. Hãy quản lý mật khẩu tại tài khoản Google.');
    if (typeof newPassword !== 'string' || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) throw new ApiError(400, 'Mật khẩu mới cần ít nhất 8 ký tự và tối đa 72 byte.');
    if (!await user.comparePassword(currentPassword)) throw new ApiError(400, 'Mật khẩu hiện tại không đúng.');
  }
  if (email !== undefined && email !== user.email) {
    const existing = await User.findOne({ email, _id: { $ne: userId } });

    if (existing) {
      throw new ApiError(400, 'Email already in use');
    }

    await requestEmailChange(userId, email);
  }

  Object.assign(user, validatedFields);

  if (newPassword) {
    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  await user.save();
  if (newPassword) await AuthSession.deleteMany({ user: userId });
  return formatUserResponse(await User.findById(userId));
};
