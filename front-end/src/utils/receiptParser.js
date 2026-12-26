const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export function parseVietnameseMoney(value) {
  const digits = value.replace(/[^\d.,]/g, '');
  if (!digits) return null;
  const normalized = digits.replace(/[.,]/g, '');
  const result = Number(normalized);
  return Number.isSafeInteger(result) && result > 0 ? result : null;
}

export function parseReceipt(text, categories = []) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const candidates = [];
  for (const line of lines) {
    const normalized = normalize(line);
    for (const match of line.matchAll(/(?:[+-]\s*)?\d{1,3}(?:[.,]\d{3})+(?:\s*(?:vnd|vnđ|đ|d))?|(?:[+-]\s*)?\d{3,12}\s*(?:vnd|vnđ|đ)/gi)) {
      const amount = parseVietnameseMoney(match[0]);
      if (amount) candidates.push({ amount, score: (/tong|thanh toan|so tien|amount|transfer|giao dich/.test(normalized) ? 3 : 0) + (/vnd|vnđ|đ/i.test(match[0]) ? 1 : 0) - (/so du|balance|phi|fee/.test(normalized) ? 4 : 0) });
    }
  }
  candidates.sort((a,b) => b.score-a.score);
  const matchDate = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  const timeMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/);
  const time = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : '';
  let date = '';
  if (matchDate) { const d = Number(matchDate[1]), m = Number(matchDate[2]), y = Number(matchDate[3]), dt = new Date(Date.UTC(y,m-1,d)); if (dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d) date = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }
  const normalized = normalize(text);
  const income = /\b(received|credit|nhan tien|tien vao|ghi co|cong tien)\b/.test(normalized);
  const expense = /\b(payment|debit|chuyen tien|thanh toan|tien ra|ghi no|mua hang)\b/.test(normalized);
  const type = income === expense ? '' : income ? 'income' : 'expense';
  const reference = text.match(/(?:mã giao dịch|ma giao dich|mã tham chiếu|ma tham chieu|reference(?:\s*(?:no|number|code))?|transaction\s*(?:id|no))\s*[:#-]?\s*([A-Za-z0-9-]{5,40})/i)?.[1] || '';
  const bank = text.match(/\b(Vietcombank|Techcombank|VietinBank|BIDV|MB\s?Bank|MBBank|ACB|VPBank|TPBank|Sacombank|VIB|Agribank)\b/i)?.[0] || '';
  const content = lines.find(line => /noi dung|content|description|dien giai/i.test(normalize(line)))?.replace(/^[^:：]*[:：]\s*/, '') || '';
  const category = type && categories.find(c => c.type === type && normalize(c.name).length > 2 && normalized.includes(normalize(c.name)));
  return { amount: candidates[0]?.amount || '', date, time, type, reference, bank, content, category: category?.id || category?._id || '' };
}
