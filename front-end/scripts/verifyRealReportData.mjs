// Read-only verification of existing statistics services against stored transactions.
// No user, transaction or configuration writes; no credentials or user details printed.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(new URL('../../back-end/package.json', import.meta.url));
require('dotenv').config({ path: fileURLToPath(new URL('../../back-end/.env', import.meta.url)), quiet: true });
const mongoose = require('mongoose');
const { default: Transaction } = await import('../../back-end/src/models/Transaction.js');
const { getMonthlyStatistics, getCategoryStatistics } = await import('../../back-end/src/services/statisticsService.js');
const { monthRange } = await import('../../back-end/src/utils/dateRange.js');
let result;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const sample = await Transaction.findOne().sort({ date: -1 }).select('user date').lean();
  if (!sample) {
    result = { status: 'NO_DATA', mode: 'read-only MongoDB', note: 'No stored transactions to verify; no fixtures inserted.' };
  } else {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit' }).formatToParts(sample.date);
    const year = Number(date.find((item) => item.type === 'year').value), month = Number(date.find((item) => item.type === 'month').value);
    const { start, end } = monthRange(year, month);
    const [monthly, categories, stored] = await Promise.all([
      getMonthlyStatistics(String(sample.user), { year }),
      getCategoryStatistics(String(sample.user), { year, month, type: 'expense' }),
      Transaction.find({ user: sample.user, date: { $gte: start, $lt: end } }).select('type amount').lean(),
    ]);
    const income = stored.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const expense = stored.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const row = monthly.find((item) => item.month === month);
    const near = (a, b) => assert.ok(Math.abs(a - b) <= Math.max(0.01, Math.abs(b) * 1e-10), 'Statistics total mismatch');
    near(row.income, income); near(row.expense, expense); near(row.balance, income - expense);
    near(categories.reduce((sum, item) => sum + item.amount, 0), expense);
    assert.equal(categories.reduce((sum, item) => sum + item.count, 0), stored.filter((item) => item.type === 'expense').length);
    result = { status: 'PASS', mode: 'read-only existing MongoDB + unchanged statistics services', checks: ['monthly income matches stored income', 'monthly expense matches stored expense', 'balance equals income minus expense', 'category amounts and counts include expense only'], storedTransactionsChecked: stored.length, databaseWrites: 0 };
  }
} finally { await mongoose.disconnect(); }
const directory = new URL('../test-artifacts/reports/', import.meta.url);
await fs.mkdir(directory, { recursive: true });
await fs.writeFile(new URL('real-data-result.json', directory), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
