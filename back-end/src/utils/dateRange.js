// Financial calendar follows Vietnam time, independently of server timezone.
export const FINANCE_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const currentPeriod = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: FINANCE_TIMEZONE, year: 'numeric', month: 'numeric' }).formatToParts(new Date());
  return Object.fromEntries(parts.filter((p) => ['year', 'month'].includes(p.type)).map((p) => [p.type, Number(p.value)]));
};
export const monthRange = (year, month) => ({
  start: new Date(Date.UTC(Number(year), Number(month) - 1, 1) - 7 * 3600000),
  end: new Date(Date.UTC(Number(year), Number(month), 1) - 7 * 3600000),
});
