import FinancialGoal from '../models/FinancialGoal.js';
import { ApiError } from '../utils/ApiError.js';

const fields = ['name', 'description', 'targetAmount', 'currentAmount', 'deadline', 'priority'];
const pickFields = (data) => Object.fromEntries(fields.filter((key) => data[key] !== undefined).map((key) => [key, data[key]]));

export const getGoals = (user) => FinancialGoal.find({ user }).sort({ createdAt: -1 });

export const getGoal = async (user, id) => {
  const goal = await FinancialGoal.findOne({ _id: id, user });
  if (!goal) throw new ApiError(404, 'Không tìm thấy mục tiêu');
  return goal;
};

export const createGoal = (user, data) => FinancialGoal.create({ ...pickFields(data), user });

export const updateGoal = async (user, id, data) => {
  const goal = await getGoal(user, id);
  Object.assign(goal, pickFields(data));
  return goal.save();
};

export const deleteGoal = async (user, id) => {
  const goal = await getGoal(user, id);
  await goal.deleteOne();
  return { id };
};

// Compare-and-swap keeps the balance, completion status and history consistent
// when multiple contributions arrive together. No multi-document transaction needed.
export const addFunds = async (user, id, data) => {
  const amount = Number(data.amount);
  if (!Number.isFinite(amount) || amount <= 0) throw new ApiError(400, 'Số tiền thêm không hợp lệ');
  const date = new Date(data.date);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Ngày thêm tiền không hợp lệ');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const goal = await getGoal(user, id);
    const next = goal.currentAmount + amount;
    if (!Number.isFinite(next) || next > Number.MAX_SAFE_INTEGER) throw new ApiError(400, 'Tổng tiền vượt giới hạn cho phép');
    const updated = await FinancialGoal.findOneAndUpdate(
      { _id: id, user, currentAmount: goal.currentAmount, targetAmount: goal.targetAmount },
      { $inc: { currentAmount: amount }, $push: { fundingHistory: { amount, date, note: data.note || '', createdAt: new Date() } }, $set: { status: next >= goal.targetAmount ? 'completed' : 'active', ...(next >= goal.targetAmount && !goal.completedAt ? { completedAt: new Date() } : {}) } },
      { new: true, runValidators: true },
    );
    if (updated) return updated;
  }
  throw new ApiError(409, 'Mục tiêu vừa được cập nhật. Vui lòng thử lại.');
};

export const undoLastFund = async (user, id, fundingId) => {
  const goal = await getGoal(user, id);
  const last = goal.fundingHistory?.at(-1);
  if (!last) throw new ApiError(400, 'Chưa có khoản đóng góp nào để hoàn tác.');
  if (String(last._id) !== String(fundingId)) throw new ApiError(409, 'Lịch sử đã thay đổi. Vui lòng mở lại lịch sử trước khi hoàn tác.');
  const next = goal.currentAmount - last.amount;
  if (!Number.isFinite(next) || next < 0) throw new ApiError(409, 'Số tiền hiện tại thấp hơn khoản đóng góp. Không thể hoàn tác vì sẽ tạo số dư âm.');
  const updated = await FinancialGoal.findOneAndUpdate(
    { _id: id, user, currentAmount: goal.currentAmount, targetAmount: goal.targetAmount, $expr: { $eq: [{ $arrayElemAt: ['$fundingHistory._id', -1] }, last._id] } },
    { $inc: { currentAmount: -last.amount }, $pop: { fundingHistory: 1 }, $set: { status: next >= goal.targetAmount ? 'completed' : 'active' } },
    { new: true, runValidators: true },
  );
  if (!updated) throw new ApiError(409, 'Mục tiêu vừa thay đổi. Vui lòng tải lại trước khi hoàn tác.');
  return updated;
};
