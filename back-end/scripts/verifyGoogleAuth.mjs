// Integration test: real HTTP, MongoDB, JWT and Google library signature verification.
// Only Google's certificate download is replaced with a fresh, test-only public key.
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';
import app from '../src/app.js';
import User from '../src/models/User.js';
import AuthSession from '../src/models/AuthSession.js';
import FinancialGoal from '../src/models/FinancialGoal.js';

dotenv.config({ quiet: true });
const run = `google-test-${Date.now()}-${randomBytes(4).toString('hex')}`;
const emails = [`${run}@example.test`, `${run}@gmail.com`, `${run}-local@example.test`, `${run}-administrator@gmail.com`];
const originalCerts = OAuth2Client.prototype.getFederatedSignonCertsAsync;
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { test: publicKey.export({ type: 'spki', format: 'pem' }) }, format: 'PEM' });
process.env.GOOGLE_CLIENT_ID = 'integration-test.apps.googleusercontent.com';
const password = randomBytes(18).toString('hex');
let server;
const credential = (overrides = {}) => jwt.sign({
  sub: run, email: emails[0], email_verified: true, name: 'Google integration test',
  aud: process.env.GOOGLE_CLIENT_ID, iss: 'https://accounts.google.com', ...overrides,
}, privateKey, { algorithm: 'RS256', keyid: 'test', ...(overrides.exp ? {} : { expiresIn: '1h' }) });
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  server = await new Promise((resolve) => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  const base = `http://127.0.0.1:${server.address().port}/api/auth`;
  async function call(route, body, status = 200, token) {
    const response = await fetch(base + route, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const result = await response.json();
    assert.equal(response.status, status, `${route}: ${result.message}`);
    return result.data;
  }
  for (const value of ['', 'invalid', credential({ aud: 'wrong' }), credential({ iss: 'https://attacker.test' }), credential({ email_verified: false })]) {
    await call('/google', { credential: value }, 401);
  }
  const parts = credential().split('.');
  parts[2] = Buffer.alloc(256).toString('base64url');
  await call('/google', { credential: parts.join('.') }, 401);
  await call('/google', { credential: credential({ exp: Math.floor(Date.now() / 1000) - 600 }) }, 401);
  console.log('PASS invalid credential, signature, audience, issuer, verified email, expiry');
  const [first, concurrent] = await Promise.all([
    call('/google', { credential: credential(), email: 'ignored@attacker.test', role: 'admin' }),
    call('/google', { credential: credential() }),
  ]);
  assert.equal(concurrent.user.id, first.user.id);
  assert.equal(first.user.role, 'user');
  assert.equal(first.user.email, emails[0]);
  assert.equal(first.user.provider, 'google');
  assert.ok(!('password' in first.user));
  assert.equal(jwt.verify(first.token, process.env.JWT_SECRET).userId, first.user.id);
  assert.equal((await call('/profile', null, 200, first.token)).user.id, first.user.id);
  const again = await call('/google', { credential: credential() });
  assert.equal(again.user.id, first.user.id);
  assert.equal(await User.countDocuments({ email: emails[0] }), 1);
  await call('/login', { email: emails[0], password }, 401);
  console.log('PASS new/repeat Google user, Mongo persistence, JWT/profile, no duplicate, no password crash');
  const local = await call('/register', { name: 'Local integration test', email: emails[1], password }, 201);
  const localBefore = await User.findById(local.user.id).select('+password');
  const linked = await call('/google', { credential: credential({ sub: `${run}-local`, email: emails[1] }) });
  assert.equal(linked.user.id, local.user.id);
  const localAfter = await User.findById(local.user.id).select('+password');
  assert.equal(localAfter.password, localBefore.password);
  assert.equal(localAfter.provider, 'local');
  assert.equal((await call('/login', { email: emails[1], password })).user.id, local.user.id);
  console.log('PASS local register/login and safe Gmail linking without password change');
  const thirdLocal = await call('/register', { name: 'Third party local', email: emails[2], password }, 201);
  const preservedGoal = await FinancialGoal.create({ user: thirdLocal.user.id, name: 'Mục tiêu thử nghiệm', targetAmount: 1000, currentAmount: 100 });
  const thirdCredential = credential({ sub: `${run}-third`, email: emails[2] });
  await call('/google', { credential: thirdCredential }, 409);
  await call('/google', { credential: thirdCredential, currentPassword: 'incorrect' }, 401);
  const thirdLinked = await call('/google', { credential: thirdCredential, currentPassword: password });
  assert.equal(thirdLinked.user.id, thirdLocal.user.id);
  assert.equal(String((await FinancialGoal.findById(preservedGoal.id)).user), thirdLocal.user.id);
  assert.equal((await call('/login', { email: emails[2], password })).user.id, thirdLocal.user.id);
  assert.equal((await call('/google', { credential: thirdCredential })).user.id, thirdLocal.user.id);
  assert.equal(await User.countDocuments({ email: emails[2] }), 1);
  const adminLocal = await call('/register', { name: 'Admin local test', email: emails[3], password }, 201);
  await User.updateOne({ _id: adminLocal.user.id }, { $set: { role: 'admin' } });
  await call('/google', { credential: credential({ sub: `${run}-admin`, email: emails[3] }) }, 403);
  assert.equal((await User.findById(adminLocal.user.id)).googleId, null);
  await User.updateOne({ _id: first.user.id }, { $set: { isActive: false } });
  await call('/google', { credential: credential() }, 403);
  await User.updateOne({ _id: first.user.id }, { $set: { isActive: true, role: 'admin' } });
  await call('/google', { credential: credential() }, 403);
  console.log('PASS third-party linking requires password, preserves identity and both login methods; disabled/admin accounts rejected');
  const invalidLocal = new User({ name: 'Local', email: 'validation@example.test' });
  assert.ok(invalidLocal.validateSync()?.errors.password);
  console.log('PASS local password remains required');
} finally {
  OAuth2Client.prototype.getFederatedSignonCertsAsync = originalCerts;
  if (mongoose.connection.readyState === 1) {
    const users = await User.find({ email: { $in: emails } }).select('_id');
    await AuthSession.deleteMany({ user: { $in: users.map(user => user._id) } });
    await FinancialGoal.deleteMany({ user: { $in: users.map(user => user._id) } });
    await User.deleteMany({ email: { $in: emails } });
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
}
