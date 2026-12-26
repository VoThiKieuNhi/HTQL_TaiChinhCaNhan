export const localDate = (value = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
};
export const currentMonth = () => localDate().slice(0, 7);
export const periodParams = (month, start, end) => {
  if (month) { const [year, number] = month.split('-'); return { year: Number(year), month: Number(number) }; }
  return { ...(start ? { startDate: `${start}T00:00:00.000+07:00` } : {}), ...(end ? { endDate: `${end}T23:59:59.999+07:00` } : {}) };
};
export const transactionTotals = (items) => items.reduce((totals, item) => {
  totals[item.type] += Number(item.amount) || 0;
  totals.count += 1;
  return totals;
}, { income: 0, expense: 0, count: 0 });
export const goalProgress = (goal) => goal.targetAmount > 0 ? Math.round(goal.currentAmount / goal.targetAmount * 100) : 0;
