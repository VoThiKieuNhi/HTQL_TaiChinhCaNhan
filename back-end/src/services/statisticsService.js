import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import { currentPeriod, monthRange, FINANCE_TIMEZONE } from '../utils/dateRange.js';

export const getMonthlyStatistics = async (userId, { year } = {}) => {
  const now = currentPeriod();
  const first = year ? { year: Number(year), month: 1 } : { year: now.year - 1, month: now.month + 1 };
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(first.year, first.month - 1 + i, 1));
    const y = date.getUTCFullYear(), m = date.getUTCMonth() + 1;
    return { year: y, month: m, monthLabel: `${y}-${String(m).padStart(2, '0')}` };
  });
  const start = monthRange(months[0].year, months[0].month).start;
  const end = monthRange(months[11].year, months[11].month).end;
  const totals = await Transaction.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId), date: { $gte: start, $lt: end } } },
    { $group: {
      _id: { $dateToString: { date: '$date', format: '%Y-%m', timezone: FINANCE_TIMEZONE } },
      income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
      expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
    } },
  ]);
  const byMonth = new Map(totals.map((t) => [t._id, t]));
  return months.map((m) => {
    const { income = 0, expense = 0 } = byMonth.get(m.monthLabel) || {};
    return { ...m, income, expense, balance: income - expense };
  });
};

export const getCategoryStatistics = async (userId, { year, month, type = 'expense' } = {}) => {
  const match = { user: new mongoose.Types.ObjectId(userId), type };
  if (year) {
    const start = monthRange(year, month || 1).start;
    const end = monthRange(year, month || 12).end;
    match.date = { $gte: start, $lt: end };
  }
  return Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$category', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'categoryInfo' } },
    { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },
    { $project: { _id: 0, categoryId: '$_id', category: { $ifNull: ['$categoryInfo.name', 'Khác'] }, amount: 1, count: 1 } },
    { $sort: { amount: -1 } },
  ]);
};
