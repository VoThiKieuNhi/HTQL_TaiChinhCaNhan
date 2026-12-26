import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { currentPeriod, monthRange } from '../utils/dateRange.js';

export const createOrUpdateBudget = asyncHandler(async (req, res) => {
  const { categoryId = null, amountLimit, month, year } = req.body;
  if (categoryId) {
    const category = await Category.findOne({ _id: categoryId, user: req.userId, type: 'expense' });
    if (!category) throw new ApiError(400, 'Danh mục chi tiêu không tồn tại hoặc không thuộc tài khoản của bạn');
  }
  const budget = await Budget.findOneAndUpdate(
    { userId: req.userId, categoryId: categoryId || null, month: Number(month), year: Number(year) },
    { $set: { amountLimit: Number(amountLimit) } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.json({ success: true, message: 'Đã lưu ngân sách', data: budget });
});

export const getBudgets = asyncHandler(async (req, res) => {
  const period = currentPeriod();
  const month = Number(req.query.month || period.month);
  const year = Number(req.query.year || period.year);
  const { start, end } = monthRange(year, month);
  const [budgets, totals] = await Promise.all([
    Budget.find({ userId: req.userId, month, year }).populate('categoryId', 'name user').sort({ categoryId: 1 }).lean(),
    Transaction.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.userId), type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', amount: { $sum: '$amount' } } },
    ]),
  ]);
  const spent = new Map(totals.map((t) => [String(t._id), t.amount]));
  const total = totals.reduce((sum, t) => sum + t.amount, 0);
  const data = budgets.map((b) => {
    const category = b.categoryId;
    // Never reveal another account's category, including legacy malformed budgets.
    const owned = category && String(category.user) === req.userId;
    const totalSpent = category ? (owned ? spent.get(String(category._id)) || 0 : 0) : total;
    return { ...b, categoryId: category?._id || null, categoryName: owned ? category.name : category ? 'Danh mục không khả dụng' : 'Hạn mức tổng tháng', totalSpent, remaining: b.amountLimit - totalSpent };
  });
  res.json({ success: true, data });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndUpdate({ _id: req.params.id, userId: req.userId }, { $set: { amountLimit: Number(req.body.amountLimit) } }, { new: true, runValidators: true });
  if (!budget) throw new ApiError(404, 'Không tìm thấy ngân sách');
  res.json({ success: true, message: 'Đã cập nhật ngân sách', data: budget });
});
export const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!budget) throw new ApiError(404, 'Không tìm thấy ngân sách');
  res.json({ success: true, message: 'Đã xóa ngân sách', data: { id: String(budget._id) } });
});
