import { localDate } from './finance.js';

export const goalLabels = { active: 'Đang thực hiện', soon: 'Sắp đến hạn', completed: 'Hoàn thành', overdue: 'Quá hạn' };
export function goalMetrics(goal, today = localDate()) {
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const progress = goal.targetAmount > 0 ? Math.min(100, Math.max(0, goal.currentAmount / goal.targetAmount * 100)) : 0;
  const deadline = goal.deadline ? localDate(goal.deadline) : null;
  const days = deadline ? (Date.parse(deadline) - Date.parse(today)) / 86400000 : null;
  const status = remaining === 0 ? 'completed' : days === null ? 'active' : days < 0 ? 'overdue' : days <= 7 ? 'soon' : 'active';
  let months = null;
  if (days !== null && days >= 0) {
    const [year, month, day] = today.split('-').map(Number);
    const [endYear, endMonth, endDay] = deadline.split('-').map(Number);
    months = Math.max(1, (endYear - year) * 12 + endMonth - month + (endDay > day ? 1 : 0));
  }
  return { remaining, progress, status, days, months, monthly: months ? Math.ceil(remaining / months) : null };
}
export function sortGoals(goals, sort) {
  return [...goals].sort((a, b) => {
    const priority = Number(Boolean(b.priority)) - Number(Boolean(a.priority));
    if (priority) return priority;
    const x = goalMetrics(a), y = goalMetrics(b);
    if (sort === 'deadline') return (a.deadline ? Date.parse(a.deadline) : Infinity) - (b.deadline ? Date.parse(b.deadline) : Infinity) || 0;
    if (sort === 'high') return y.progress - x.progress;
    if (sort === 'low') return x.progress - y.progress;
    if (sort === 'remaining') return y.remaining - x.remaining;
    return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
  });
}
export function contributionMonths(history = []) {
  const totals = new Map();
  history.forEach(item => { const month = localDate(item.date).slice(0, 7); totals.set(month, (totals.get(month) || 0) + item.amount); });
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([month, amount]) => ({ month, amount }));
}
