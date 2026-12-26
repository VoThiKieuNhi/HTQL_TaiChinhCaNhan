import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import FinancialGoal from '../models/FinancialGoal.js';
import User from '../models/User.js';
import { getSettings } from './settingsService.js';
import { ApiError } from '../utils/ApiError.js';

export async function evaluateNotifications(user) {
  if (!await User.exists({ _id: user, deletionRequestedAt: null, isActive: true })) return;
  const settings = await getSettings(user);
  const add = async (type, key, message, href) => {
    if (!settings.notifications[type]) return;
    try { await Notification.updateOne({ user, key }, { $setOnInsert: { user, key, type, message, href } }, { upsert: true }); }
    catch (error) { if (error.code !== 11000) throw error; }
  };
  const budgets = await Budget.find({ userId: user }).populate('categoryId', 'name');
  for (const budget of budgets) {
    if (!(budget.amountLimit > 0)) continue;
    const start = new Date(Date.UTC(budget.year, budget.month - 1, 1) - 7 * 3600000);
    const end = new Date(Date.UTC(budget.year, budget.month, 1) - 7 * 3600000);
    const match = { user: new mongoose.Types.ObjectId(user), type: 'expense', date: { $gte: start, $lt: end } };
    if (budget.categoryId) match.category = budget.categoryId._id;
    const [sum] = await Transaction.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    const ratio = (sum?.total || 0) / budget.amountLimit;
    const name = budget.categoryId?.name || 'Tổng chi tiêu';
    if (ratio >= 1) await add('budgetExceeded', `budget:${budget.id}:100`, `${name} đã đạt hoặc vượt ngân sách tháng ${budget.month}/${budget.year}.`, '/budgets');
    else if (ratio >= .8) await add('budgetWarning', `budget:${budget.id}:80`, `${name} đã sử dụng ít nhất 80% ngân sách tháng ${budget.month}/${budget.year}.`, '/budgets');
  }
  const goals = await FinancialGoal.find({ user, $expr: { $gte: ['$currentAmount', { $multiply: ['$targetAmount', 0.8] }] } });
  for (const goal of goals) {
    if (goal.currentAmount >= goal.targetAmount) await add('goalCompleted', `goal:${goal.id}`, `Chúc mừng! Bạn đã hoàn thành mục tiêu “${goal.name}”.`, '/goals');
    else await add('goalProgress', `goal:${goal.id}:80`, `Bạn đã đạt 80% mục tiêu “${goal.name}”.`, '/goals');
  }
  const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const start = new Date(`${day}T00:00:00+07:00`);
  if (!await Transaction.exists({ user, createdAt: { $gte: start } })) await add('reminder', `reminder:${day}`, 'Hôm nay bạn chưa ghi chép giao dịch. Hãy cập nhật thu chi của mình nhé!', '/transactions');
}

export async function listNotifications(user, page = 1) {
  if (!Number.isInteger(page) || page < 1 || page > 100000) throw new ApiError(400, 'Trang không hợp lệ.');
  await evaluateNotifications(user);
  const filter = { user, deletedAt: null };
  const [notifications, unreadCount, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 20).limit(20),
    Notification.countDocuments({ ...filter, readAt: null }), Notification.countDocuments(filter),
  ]);
  return { notifications, unreadCount, total, page, pageSize: 20 };
}
export async function changeNotification(user, id, remove = false) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Mã thông báo không hợp lệ.');
  const result = await Notification.findOneAndUpdate({ _id: id, user, deletedAt: null }, { $set: remove ? { deletedAt: new Date() } : { readAt: new Date() } }, { new: true });
  if (!result) throw new ApiError(404, 'Không tìm thấy thông báo.');
  return result;
}
export const readAllNotifications = user => Notification.updateMany({ user, deletedAt: null, readAt: null }, { $set: { readAt: new Date() } });
