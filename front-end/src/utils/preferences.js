export const defaultSettings = { theme: 'light', accent: 'blue', currency: 'VND', locale: 'vi-VN', grouping: true, symbolPosition: 'after', pageSize: 10, notifications: { budgetWarning: true, budgetExceeded: true, goalProgress: true, goalCompleted: true, reminder: true } };
let financialSettings = defaultSettings;
export const setFinancialSettings = settings => { financialSettings = settings; };
export function formatMoney(amount = 0, settings = financialSettings) {
  const number = new Intl.NumberFormat(settings.locale, { useGrouping: settings.grouping, maximumFractionDigits: settings.currency === 'VND' ? 0 : 2 }).format(Number(amount) || 0);
  const symbol = { VND: '₫', USD: '$', EUR: '€' }[settings.currency];
  return settings.symbolPosition === 'before' ? `${symbol} ${number}` : `${number} ${symbol}`;
}
