import AccountSettings from '../models/AccountSettings.js';
import { ApiError } from '../utils/ApiError.js';

const options = { theme: ['light', 'dark', 'system'], accent: ['blue', 'green', 'purple', 'pink'], currency: ['VND', 'USD', 'EUR'], locale: ['vi-VN', 'en-US', 'de-DE'], symbolPosition: ['before', 'after'], pageSize: [5, 10, 20, 50] };
export const getSettings = async user => {
  try { return await AccountSettings.findOneAndUpdate({ user }, { $setOnInsert: { user } }, { upsert: true, new: true, setDefaultsOnInsert: true }); }
  catch (error) { if (error.code === 11000) return AccountSettings.findOne({ user }); throw error; }
};
export const updateSettings = async (user, body) => {
  if (!body || Array.isArray(body) || !Object.keys(body).length) throw new ApiError(400, 'Vui lòng cung cấp cài đặt cần thay đổi.');
  const fields = {};
  for (const [key, value] of Object.entries(body)) {
    if (key === 'notifications') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new ApiError(400, 'Cài đặt thông báo không hợp lệ.');
      for (const [type, enabled] of Object.entries(value)) {
        if (!['budgetWarning', 'budgetExceeded', 'goalProgress', 'goalCompleted', 'reminder'].includes(type) || typeof enabled !== 'boolean') throw new ApiError(400, 'Loại thông báo không hợp lệ.');
        fields[`notifications.${type}`] = enabled;
      }
    } else if ((Object.hasOwn(options, key) && options[key].includes(value)) || (key === 'grouping' && typeof value === 'boolean')) fields[key] = value;
    else throw new ApiError(400, 'Giá trị cài đặt không hợp lệ.');
  }
  await getSettings(user);
  return AccountSettings.findOneAndUpdate({ user }, { $set: fields }, { new: true, runValidators: true });
};
