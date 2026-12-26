import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { fileURLToPath } from 'node:url';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Transaction from '../src/models/Transaction.js';
import Budget from '../src/models/Budget.js';
import FinancialGoal from '../src/models/FinancialGoal.js';
import AccountSettings from '../src/models/AccountSettings.js';
import Notification from '../src/models/Notification.js';
import { lockAccount, purgeAccount } from '../src/services/accountService.js';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const ids = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
const password = crypto.randomBytes(20).toString('hex');
const checks = [];
const originalCerts = OAuth2Client.prototype.getFederatedSignonCertsAsync;
const originalClientId = process.env.GOOGLE_CLIENT_ID;
let server;
const pass = message => { checks.push(message); console.log('PASS ' + message); };
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([AccountSettings.init(), Notification.init()]);
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const origin = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (method, path, token, body, status = 200) => {
    const response = await fetch(origin + path, { method, headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const result = await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${result.message}`);
    return result.data;
  };
  const accounts = [];
  for (const _id of ids) {
    const user = await User.create({ _id, name: 'Settings isolated test', email: `settings-${_id}@example.test`, password });
    accounts.push(await call('POST', '/auth/login', null, { email: user.email, password }));
  }
  const [a, b] = accounts;
  for (const path of ['/settings', '/notifications']) await call('GET', path, null, undefined, 401);
  const defaults = (await call('GET', '/settings', a.token)).settings;
  assert.equal(defaults.theme, 'light'); assert.equal(defaults.currency, 'VND');
  await call('PATCH', '/settings', a.token, { theme: 'system', accent: 'pink', currency: 'EUR', locale: 'de-DE', grouping: false, symbolPosition: 'before', pageSize: 5, notifications: { reminder: false } });
  const loginAgain = await call('POST', '/auth/login', null, { email: a.user.email, password });
  const persisted = (await call('GET', '/settings', loginAgain.token)).settings;
  assert.equal(persisted.pageSize, 5); assert.equal(persisted.accent, 'pink'); assert.equal(persisted.notifications.reminder, false);
  assert.equal((await call('GET', '/settings', b.token)).settings.currency, 'VND');
  for (const invalid of [{ pageSize: 7 }, { currency: 'JPY' }, { theme: 'invalid' }, { user: b.user.id }, { notifications: { reminder: 'false' } }]) await call('PATCH', '/settings', a.token, invalid, 400);
  pass('Settings defaults, strict validation, persistence after login, account isolation');
  const cat = (await call('POST', '/categories', a.token, { name: 'Settings test expense', type: 'expense' }, 201)).category;
  const now = new Date(), vn = new Date(now.getTime() + 7 * 3600000), month = vn.getUTCMonth() + 1, year = vn.getUTCFullYear();
  await call('POST', '/budgets', a.token, { categoryId: cat.id, amountLimit: 1000000, month, year });
  const tx = (await call('POST', '/transactions', a.token, { category: cat.id, type: 'expense', amount: 800000, date: now.toISOString(), note: '80 percent test' }, 201)).transaction;
  let list = await call('GET', '/notifications', a.token);
  assert.equal(list.notifications.filter(n => n.type === 'budgetWarning').length, 1);
  await Promise.all(Array.from({ length: 4 }, () => call('GET', '/notifications', a.token)));
  assert.equal(await Notification.countDocuments({ user: a.user.id, type: 'budgetWarning' }), 1);
  const warning = list.notifications.find(n => n.type === 'budgetWarning');
  await call('PATCH', `/notifications/${warning._id}`, b.token, { read: true }, 404);
  await call('DELETE', `/notifications/${warning._id}`, b.token, undefined, 404);
  await call('PATCH', `/notifications/${warning._id}`, a.token, { read: true });
  await call('DELETE', `/notifications/${warning._id}`, a.token);
  list = await call('GET', '/notifications', a.token);
  assert.equal(list.notifications.filter(n => n.type === 'budgetWarning').length, 0);
  await call('PUT', `/transactions/${tx.id}`, a.token, { amount: 1100000 });
  list = await call('GET', '/notifications', a.token);
  assert.equal(list.notifications.filter(n => n.type === 'budgetExceeded').length, 1);
  await call('PATCH', '/notifications/read-all', a.token, { read: true });
  assert.equal((await call('GET', '/notifications', a.token)).unreadCount, 0);
  assert.equal((await Transaction.findById(tx.id)).amount, 1100000);
  pass('Real budget thresholds 80%/110%, dedup under concurrent polling, read/delete ownership, tombstone, read all, unchanged money');
  const goal = (await call('POST', '/goals', a.token, { name: 'Settings completion test', targetAmount: 1000000 }, 201)).goal;
  await call('PATCH', `/goals/${goal._id}/add-funds`, a.token, { amount: 800000, date: now.toISOString(), note: 'Progress' });
  assert.equal((await call('GET', '/notifications', a.token)).notifications.filter(n => n.type === 'goalProgress').length, 1);
  await call('GET', '/notifications', a.token);
  assert.equal(await Notification.countDocuments({ user: a.user.id, type: 'goalProgress' }), 1);
  await call('PATCH', `/goals/${goal._id}/add-funds`, a.token, { amount: 200000, date: now.toISOString(), note: 'Complete' });
  assert.equal((await call('GET', '/notifications', a.token)).notifications.filter(n => n.type === 'goalCompleted').length, 1);
  await call('PATCH', '/settings', a.token, { notifications: { goalCompleted: false } });
  await call('POST', '/goals', a.token, { name: 'Muted completed goal', targetAmount: 1, currentAmount: 1 }, 201);
  await call('GET', '/notifications', a.token);
  assert.equal(await Notification.countDocuments({ user: a.user.id, type: 'goalCompleted' }), 1);
  await call('GET', '/notifications', b.token); await call('GET', '/notifications', b.token);
  assert.equal(await Notification.countDocuments({ user: b.user.id, type: 'reminder' }), 1);
  pass('Real goal completion, disabled notification type, one daily in-app reminder');
  await call('PUT', '/auth/profile', a.token, { currentPassword: 'incorrect', newPassword: password + 'new' }, 400);
  await call('PUT', '/auth/profile', a.token, { currentPassword: password, newPassword: password + 'new' });
  a.token = (await call('POST', '/auth/login', null, { email: a.user.email, password: password + 'new' })).token;
  await call('DELETE', '/users/me', a.token, { confirmation: 'NO', currentPassword: password + 'new' }, 400);
  await call('DELETE', '/users/me', a.token, { confirmation: 'XÓA', currentPassword: 'incorrect' }, 400);
  assert.ok(await User.exists({ _id: a.user.id }));
  await call('DELETE', '/users/me', a.token, { confirmation: 'XÓA', currentPassword: password + 'new', userId: b.user.id });
  for (const [Model, field] of [[Transaction, 'user'], [Category, 'user'], [FinancialGoal, 'user'], [Budget, 'userId'], [AccountSettings, 'user'], [Notification, 'user']]) assert.equal(await Model.countDocuments({ [field]: a.user.id }), 0);
  assert.equal(await User.exists({ _id: a.user.id }), null);
  assert.ok(await User.exists({ _id: b.user.id })); assert.ok(await AccountSettings.exists({ user: b.user.id }));
  await call('GET', '/auth/profile', a.token, undefined, 401);
  await call('POST', '/auth/login', null, { email: b.user.email, password });
  pass('Password update/login, wrong reauthentication rejected, confirmed self-deletion cascade, old JWT rejected, other user untouched');
  // Fault injection targets only this test account. Cleanup is resumed by ID,
  // never by scanning or changing existing users.
  const originalDelete = Category.deleteMany;
  try {
    Category.deleteMany = async filter => { if (String(filter.user) === b.user.id) throw new Error('TEST injected interruption'); return originalDelete.call(Category, filter); };
    await call('DELETE', '/users/me', b.token, { confirmation: 'XÓA', currentPassword: password }, 503);
  } finally { Category.deleteMany = originalDelete; }
  assert.ok((await User.findById(b.user.id)).deletionRequestedAt);
  await call('GET', '/transactions', b.token, undefined, 401);
  await purgeAccount(b.user.id);
  assert.equal(await User.exists({ _id: b.user.id }), null);
  assert.equal(await Notification.countDocuments({ user: b.user.id }), 0);
  pass('Interrupted deletion blocks access and resumes idempotently without orphan settings/notifications');
  const googleId = new mongoose.Types.ObjectId(); ids.push(googleId);
  const googleUser = await User.create({ _id: googleId, name: 'Google deletion test', email: `google-settings-${googleId}@example.test`, provider: 'google', googleId: String(googleId) });
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { test: publicKey.export({ type: 'spki', format: 'pem' }) }, format: 'PEM' });
  process.env.GOOGLE_CLIENT_ID = 'settings-test.apps.googleusercontent.com';
  const token = jwt.sign({ userId: googleUser.id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const credential = overrides => jwt.sign({ sub: googleUser.googleId, email: googleUser.email, email_verified: true, aud: process.env.GOOGLE_CLIENT_ID, iss: 'https://accounts.google.com', ...overrides }, privateKey, { algorithm: 'RS256', keyid: 'test', expiresIn: '1h' });
  await call('PUT', '/auth/profile', token, { currentPassword: 'not-google-password', newPassword: password }, 400);
  for (const value of ['invalid', credential({ sub: 'another-user' }), credential({ aud: 'wrong' }), credential({ iat: Math.floor(Date.now() / 1000) - 600 })]) await call('DELETE', '/users/me', token, { confirmation: 'XÓA', credential: value }, 400);
  await call('DELETE', '/users/me', token, { confirmation: 'XÓA', credential: credential({}) });
  assert.equal(await User.exists({ _id: googleId }), null);
  pass('Google-only password handling; reauthentication checks signature/audience/sub/freshness and deletes correct user (test signing key)');
  await fs.writeFile(new URL('../../docs/SETTINGS_API_TEST_RESULTS.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), realHttpAndMongo: true, checks, liveGoogleReauthenticationTested: false }, null, 2));
} finally {
  OAuth2Client.prototype.getFederatedSignonCertsAsync = originalCerts;
  if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = originalClientId;
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1) {
    for (const id of ids) {
      const release = await lockAccount(id);
      try { await User.updateOne({ _id: id }, { $set: { deletionRequestedAt: new Date() } }); await purgeAccount(id); }
      finally { release(); }
    }
  }
  await mongoose.disconnect();
}
