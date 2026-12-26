import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import { currentPeriod, monthRange } from '../utils/dateRange.js';

const toObjectId = (userId) => new mongoose.Types.ObjectId(userId);

export const getDashboard = async (userId) => {
  const { year, month } = currentPeriod();
  const { start, end } = monthRange(year, month);
  const [result] = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), date: { $gte: start, $lt: end } } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
            },
          },
        ],
        transactionCount: [{ $count: 'count' }],
      },
    },
  ]);

  const totals = result?.totals ?? [];
  const totalIncome =
    totals.find((item) => item._id === 'income')?.total ?? 0;
  const totalExpense =
    totals.find((item) => item._id === 'expense')?.total ?? 0;
  const transactionCount = result?.transactionCount[0]?.count ?? 0;

  return {
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    transactionCount,
  };
};
