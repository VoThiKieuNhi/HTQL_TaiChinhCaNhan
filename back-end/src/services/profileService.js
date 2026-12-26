import { ApiError } from '../utils/ApiError.js';
import { sanitizeAvatar } from '../utils/avatarPng.js';
export async function validatedProfile(input) {
  const result = {};
  for (const [key, max] of [['phone', 25], ['address', 300], ['occupation', 100]]) if (input[key] !== undefined) {
    if (typeof input[key] !== 'string' || input[key].length > max) throw new ApiError(400, `Thông tin ${key} không hợp lệ.`);
    result[key] = input[key].trim();
  }
  if (result.phone && !/^\+?[\d\s().-]{7,25}$/.test(result.phone)) throw new ApiError(400, 'Số điện thoại không hợp lệ.');
  if (input.birthday !== undefined) {
    if (!input.birthday) result.birthday = null;
    else {
      if (typeof input.birthday !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.birthday)) throw new ApiError(400, 'Ngày sinh không hợp lệ.');
      const date = new Date(input.birthday + 'T00:00:00Z');
      const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== input.birthday || input.birthday > today || input.birthday < '1900-01-01') throw new ApiError(400, 'Ngày sinh phải hợp lệ, từ năm 1900 và không lớn hơn hôm nay.');
      result.birthday = date;
    }
  }
  if (input.estimatedIncome !== undefined) {
    if (input.estimatedIncome === null || input.estimatedIncome === '') result.estimatedIncome = null;
    else if (typeof input.estimatedIncome !== 'number' || !Number.isFinite(input.estimatedIncome) || input.estimatedIncome < 0 || input.estimatedIncome > Number.MAX_SAFE_INTEGER) throw new ApiError(400, 'Thu nhập ước tính phải là số không âm hợp lệ.');
    else result.estimatedIncome = input.estimatedIncome;
  }
  if (input.avatar !== undefined) {
    if (input.avatar === null || input.avatar === '') result.avatar = null;
    else result.avatar = sanitizeAvatar(input.avatar);
  }
  return result;
}
