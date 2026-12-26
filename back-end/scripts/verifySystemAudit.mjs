import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Transaction from '../src/models/Transaction.js';
import Budget from '../src/models/Budget.js';
import FinancialGoal from '../src/models/FinancialGoal.js';
import { currentPeriod, monthRange } from '../src/utils/dateRange.js';

dotenv.config({ quiet: true });
const ownedUsers = [];
const results = [];
let server;
const record = (name) => { results.push(name); console.log(`PASS ${name}`); };
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  server = await new Promise((resolve) => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  const baseURL = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, route, token, body, status = 200) => {
    const response = await fetch(baseURL + route, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const json = await response.json();
    assert.equal(response.status, status, `${method} ${route}: ${response.status} ${json.message || ''}`);
    return json.data;
  };
  const password = crypto.randomBytes(18).toString('hex');
  const runId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const email = `finance-test-${runId}@example.test`;
  const account = await call('POST', '/auth/register', null, { name: 'Kiểm thử tài chính', email, password }, 201);
  ownedUsers.push(account.user.id);
  const other = await call('POST', '/auth/register', null, { name: 'Kiểm thử cách ly', email: `other-${runId}@example.test`, password }, 201);
  ownedUsers.push(other.user.id);
  const { token } = await call('POST', '/auth/login', null, { email, password });
  assert.equal((await call('GET', '/auth/profile', token)).user.id, account.user.id);
  await call('GET', '/goals', null, null, 401);
  await call('GET','/goals',jwt.sign({userId:account.user.id},process.env.JWT_SECRET,{expiresIn:-10}),null,401);
  await call('GET', '/admin/dashboard', token, null, 403);
  record('JWT login/profile, unauthenticated and admin access guards');

  const incomeCategory = (await call('POST', '/categories', token, { name: 'Lương', type: 'income' }, 201)).category;
  const expenseCategory = (await call('POST', '/categories', token, { name: 'Ăn uống', type: 'expense' }, 201)).category;
  await call('PUT', `/categories/${incomeCategory.id}`, other.token, { name: 'Không được sửa' }, 404);
  const tempCategory = (await call('POST', '/categories', token, { name: 'Danh mục thử', type: 'expense' }, 201)).category;
  await call('PUT', `/categories/${tempCategory.id}`, token, { name: 'Đã sửa', type: 'income' });
  await call('DELETE', `/categories/${tempCategory.id}`, token);
  assert.equal(await Category.countDocuments({ _id: tempCategory.id, user: account.user.id }), 0);
  record('Category Create/Read/Update/Delete persisted in MongoDB; ownership enforced');

  const { year, month } = currentPeriod();
  const date = `${year}-${String(month).padStart(2, '0')}-15T12:00:00+07:00`;
  const income = (await call('POST', '/transactions', token, { category: incomeCategory.id, type: 'income', amount: 5000000, date, note: 'Lương kiểm thử' }, 201)).transaction;
  const expense = (await call('POST', '/transactions', token, { category: expenseCategory.id, type: 'expense', amount: 100000, date, note: 'Ăn trưa kiểm thử' }, 201)).transaction;
  assert.equal(await Transaction.countDocuments({ user: account.user.id }), 2);
  let dashboard = (await call('GET', '/dashboard', token)).dashboard;
  assert.deepEqual([dashboard.totalIncome, dashboard.totalExpense, dashboard.balance, dashboard.transactionCount], [5000000, 100000, 4900000, 2]);
  const monthly = (await call('GET', `/statistics/monthly?year=${year}`, token)).monthly.find((row) => row.month === month);
  assert.equal(monthly.income, 5000000); assert.equal(monthly.expense, 100000);
  assert.equal((await call('GET', `/statistics/categories?year=${year}&month=${month}`, token)).categories[0].amount, 100000);
  assert.equal((await call('GET', '/categories', token)).categories.find((c) => c.id === expenseCategory.id).transactionCount, 1);
  record('Requested workflow: 5,000,000 income / 100,000 expense / 4,900,000 balance; charts and 2 recent transactions');

  assert.equal((await call('GET', `/transactions/${expense.id}`, token)).transaction.amount, 100000);
  await call('PUT', `/transactions/${expense.id}`, token, { amount: 120000 });
  assert.equal((await Transaction.findById(expense.id)).amount, 120000);
  await call('PUT', `/transactions/${expense.id}`, token, { amount: 100000 });
  for (const method of ['GET', 'PUT', 'DELETE']) await call(method, `/transactions/${expense.id}`, other.token, method === 'PUT' ? { amount: 1 } : null, 404);
  assert.equal((await call('GET', '/transactions', other.token)).transactions.length, 0);
  await call('POST', '/transactions', other.token, { category: expenseCategory.id, type: 'expense', amount: 1, date }, 404);
  await call('DELETE', `/categories/${expenseCategory.id}`, token, null, 400);
  await call('PUT', `/categories/${expenseCategory.id}`, token, { type: 'income' }, 400);
  assert.equal((await call('GET', `/transactions?type=income&month=${month}&year=${year}`, token)).transactions.length, 1);
  assert.equal((await call('GET', `/transactions?category=${expenseCategory.id}`, token)).transactions.length, 1);
  await call('GET', '/transactions?month=13&year=2026', token, null, 400);
  await call('POST', '/transactions', token, { category: expenseCategory.id, type: 'expense', amount: -1, date }, 400);
  record('Transaction CRUD update/read, type/category/date filters, linked-category guards, cross-user isolation');

  await call('POST', '/budgets', token, { categoryId: expenseCategory.id, month, year, amountLimit: 110000 });
  let budgets = await call('GET', `/budgets?month=${month}&year=${year}`, token);
  assert.equal(budgets[0].totalSpent, 100000); assert.equal(budgets[0].remaining, 10000);
  await call('POST', '/budgets', token, { categoryId: expenseCategory.id, month, year, amountLimit: 90000 });
  budgets = await call('GET', `/budgets?month=${month}&year=${year}`, token);
  assert.equal(budgets[0].remaining, -10000);
  assert.equal(await Budget.countDocuments({ userId: account.user.id, categoryId: expenseCategory.id }), 1);
  await call('POST', '/budgets', other.token, { categoryId: expenseCategory.id, month, year, amountLimit: 1000 }, 400);
  await call('POST', '/budgets', token, { categoryId: incomeCategory.id, month, year, amountLimit: 1000 }, 400);
  await call('POST', '/budgets', token, { month: 13, year, amountLimit: -1 }, 400);
  assert.equal((await call('GET', '/budgets', other.token)).length, 0);
  record('Budget create/update, near-limit and over-limit totals, validation and ownership');

  const goal = (await call('POST', '/goals', token, { name: 'Mua laptop', description: 'Dành cho học tập', targetAmount: 10000000, currentAmount: 1000000, deadline: `${year + 1}-12-31`, user: other.user.id }, 201)).goal;
  assert.equal(goal.description, 'Dành cho học tập');
  assert.equal(goal.user, account.user.id); assert.equal(goal.status, 'active');
  assert.equal((await FinancialGoal.findById(goal._id)).name, 'Mua laptop');
  assert.equal((await call('GET', `/goals/${goal._id}`, token)).goal._id, goal._id);
  const updated = (await call('PUT', `/goals/${goal._id}`, token, { currentAmount: 10000000, name: 'Laptop hoàn thành' })).goal;
  assert.equal(updated.status, 'completed');
  const lowered = (await call('PUT', `/goals/${goal._id}`, token, { currentAmount: 2000000 })).goal;
  assert.equal(lowered.status, 'active');
  for (const method of ['GET', 'PUT', 'DELETE']) await call(method, `/goals/${goal._id}`, other.token, method === 'PUT' ? { name: 'Không được sửa' } : null, 404);
  assert.equal((await call('GET', '/goals', other.token)).goals.length, 0);
  await call('POST', '/goals', token, { name: 'Sai', targetAmount: 0 }, 400);
  await call('PUT', `/goals/${goal._id}`, token, { currentAmount: -1 }, 400);
  await call('GET', '/goals/not-an-id', token, null, 400);
  const temporaryGoal = (await call('POST', '/goals', token, { name: 'Xóa thử', targetAmount: 1 }, 201)).goal;
  await call('DELETE', `/goals/${temporaryGoal._id}`, token);
  assert.equal(await FinancialGoal.countDocuments({ _id: temporaryGoal._id }), 0);
  record('FinancialGoal full CRUD in MongoDB, auto-completion/reopen, validation and owner isolation');


  const fundsGoal = (await call('POST','/goals',token,{name:'Funding audit',targetAmount:10000000},201)).goal;
  await call('PATCH', '/goals/'+fundsGoal._id+'/add-funds',other.token,{amount:1,date},404);
  for(const amount of [500000,1000000])await call('PATCH','/goals/'+fundsGoal._id+'/add-funds',token,{amount,date,note:'Audit'});
  let funded=(await call('GET','/goals/'+fundsGoal._id,token)).goal;
  assert.equal(funded.currentAmount,1500000);assert.equal(funded.fundingHistory.length,2);
  funded=(await call('PATCH','/goals/'+fundsGoal._id+'/undo-last-fund',token,{fundingId:funded.fundingHistory.at(-1)._id})).goal;
  assert.equal(funded.currentAmount,500000);assert.equal(funded.fundingHistory.length,1);
  funded=(await call('PATCH','/goals/'+fundsGoal._id+'/add-funds',token,{amount:9500000,date})).goal;assert.equal(funded.status,'completed');
  funded=(await call('PATCH','/goals/'+fundsGoal._id+'/undo-last-fund',token,{fundingId:funded.fundingHistory.at(-1)._id})).goal;assert.equal(funded.status,'active');
  await call('DELETE','/goals/'+fundsGoal._id,token);
  for(const amount of ['NaN','Infinity','1e309',0,-1])await call('POST','/transactions',token,{category:expenseCategory.id,type:'expense',amount,date},400);
  await call('POST','/transactions',token,{category:expenseCategory.id,type:'expense',amount:1,date:'2026-02-30'},400);
  await call('POST','/auth/register',null,{email:'bad',password:'1',name:'Invalid'},400);
  await call('GET','/transactions/not-an-id',token,null,400);
  record('Funding history/undo persisted; completed reopens; nonfinite amounts and impossible dates rejected');
  const beforeMonth = new Date(monthRange(year, month).start.getTime() - 1).toISOString();
  const boundary = (await call('POST', '/transactions', token, { category: expenseCategory.id, type: 'expense', amount: 700, date: beforeMonth }, 201)).transaction;
  dashboard = (await call('GET', '/dashboard', token)).dashboard;
  assert.equal(dashboard.totalExpense, 100000);
  await call('DELETE', `/transactions/${boundary.id}`, token);
  assert.equal(await Transaction.countDocuments({ _id: boundary.id }), 0);
  record('Vietnam month boundary, monthly balance and transaction DELETE verified');

  const profile = (await call('PUT', '/auth/profile', token, { name: 'Kiểm thử cập nhật' })).user;
  assert.equal(profile.name, 'Kiểm thử cập nhật');
  record('Profile update persisted; existing auth contracts preserved');

  await call('PUT', '/auth/profile', token, { currentPassword: password, newPassword: `${password}-changed` });
  await call('POST', '/auth/login', null, { email, password }, 401);
  await call('POST', '/auth/login', null, { email, password: `${password}-changed` });
  await call('PUT', '/auth/profile', token, { currentPassword: `${password}-changed`, newPassword: password });
  record('Password change and login with updated credentials');

  // Administrative fixtures are new accounts created only for this test run.
  const adminEmail = `admin-${runId}@example.test`;
  const admin = await User.create({ name: 'Admin kiểm thử', email: adminEmail, password, role: 'admin' });
  ownedUsers.push(String(admin._id));
  const adminSession = await call('POST', '/auth/login', null, { email: adminEmail, password });
  assert.equal(adminSession.user.role, 'admin');
  assert.ok((await call('GET', '/admin/users', adminSession.token)).users.some((u) => u.id === account.user.id));
  assert.ok((await call('GET', '/admin/dashboard', adminSession.token)).dashboard.totalUsers >= ownedUsers.length);
  await call('DELETE', `/admin/users/${admin._id}`, adminSession.token, null, 400);
  const deletionUser = (await call('POST', '/admin/users', adminSession.token, { name: 'User kiểm thử dọn dữ liệu', email: `delete-${runId}@example.test`, password, role: 'user' }, 201)).user;
  ownedUsers.push(deletionUser.id);
  const deletionToken = (await call('POST', '/auth/login', null, { email: deletionUser.email, password })).token;
  const deletionCategory = (await call('POST', '/categories', deletionToken, { name: 'Dọn dữ liệu', type: 'expense' }, 201)).category;
  await call('POST', '/transactions', deletionToken, { category: deletionCategory.id, amount: 100, type: 'expense', date }, 201);
  await call('POST', '/budgets', deletionToken, { categoryId: deletionCategory.id, month, year, amountLimit: 1000 });
  await call('POST', '/goals', deletionToken, { name: 'Dọn mục tiêu', targetAmount: 1000 }, 201);
  await call('PATCH', '/admin/users/'+deletionUser.id+'/status', adminSession.token, {isActive:false});
  await call('GET','/auth/profile',deletionToken,null,403);
  await call('PATCH', '/admin/users/'+deletionUser.id+'/status', adminSession.token, {isActive:true});
  await call('GET','/admin/users/'+deletionUser.id,adminSession.token);
  await call('DELETE', '/admin/users/'+deletionUser.id, adminSession.token);
  assert.deepEqual(await Promise.all([
    User.countDocuments({ _id: deletionUser.id }), Category.countDocuments({ user: deletionUser.id }),
    Transaction.countDocuments({ user: deletionUser.id }), Budget.countDocuments({ userId: deletionUser.id }), FinancialGoal.countDocuments({ user: deletionUser.id }),
  ]), [0, 0, 0, 0, 0]);
  await call('GET', '/auth/profile', deletionToken, null, 401);
  record('Admin login/users/dashboard/delete and cleanup of Transactions, Categories, Budgets, FinancialGoals');

  if (process.argv.includes('--browser')) {
    const { browserSmoke } = await import('./systemBrowserAudit.mjs');
    await browserSmoke({ baseURL, email, password, incomeCategory, expenseCategory, adminEmail, deleteEmail: other.user.email });
    assert.equal(await User.countDocuments({ _id: other.user.id }), 0);
    record('Real browser login, route navigation, transaction/goal CRUD, responsive and Network checks');
  }
  await fs.writeFile(new URL('../SYSTEM_AUDIT_RESULTS.json', import.meta.url), JSON.stringify({ testedAt: new Date().toISOString(), status: 'passed', mongoVerified: true, browser: process.argv.includes('--browser'), checks: results }, null, 2));
  console.log(`PASS ${results.length} groups; dedicated test users will be cleaned up.`);
} catch (error) {
  await fs.writeFile(new URL('../SYSTEM_AUDIT_RESULTS.json', import.meta.url), JSON.stringify({ testedAt: new Date().toISOString(), status: 'failed', errorType: error.name, checksPassedBeforeFailure: results }, null, 2));
  // Do not log connection strings or credentials from driver errors.
  if (error.name === 'AssertionError' || !/Mongo|ServerSelection/.test(error.name)) console.error('FAIL', error.message);
  else console.error('FAIL DATABASE', error.name);
  process.exitCode = 1;
} finally {
  for (const user of ownedUsers) {
    await Promise.all([Transaction.deleteMany({ user }), Category.deleteMany({ user }), Budget.deleteMany({ userId: user }), FinancialGoal.deleteMany({ user })]);
    await User.deleteOne({ _id: user });
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
}
