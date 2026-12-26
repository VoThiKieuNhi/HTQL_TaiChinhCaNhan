// Isolated SMTP integration test: local server captures test mail only; no real email is sent.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import net from 'node:net';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from '../src/app.js';
import User from '../src/models/User.js';
import EmailChallenge from '../src/models/EmailChallenge.js';
import AuthSession from '../src/models/AuthSession.js';
import AuthRateLimit from '../src/models/AuthRateLimit.js';
import { hashSecret } from '../src/services/sessionService.js';
dotenv.config();
const id = new mongoose.Types.ObjectId();
const email = `otp-${id}@example.test`;
const missing = `missing-${id}@example.test`;
const ip = '198.18.0.43';
const password = crypto.randomBytes(16).toString('hex');
let mail = '', server, smtp;
const sockets = new Set();
try {
  smtp = net.createServer(socket => {
    sockets.add(socket); socket.on('close', () => sockets.delete(socket));
    socket.setEncoding('utf8'); socket.write('220 local-test ESMTP\r\n');
    let buffer = '', data = false;
    socket.on('data', chunk => {
      buffer += chunk;
      while (buffer.includes('\r\n')) {
        const i = buffer.indexOf('\r\n'), line = buffer.slice(0, i); buffer = buffer.slice(i + 2);
        if (data) { if (line === '.') { data = false; socket.write('250 queued\r\n'); } else mail += line + '\n'; continue; }
        if (/^(EHLO|HELO)/i.test(line)) socket.write('250-local-test\r\n250 OK\r\n');
        else if (/^DATA/i.test(line)) { data = true; socket.write('354 send data\r\n'); }
        else if (/^QUIT/i.test(line)) { socket.end('221 bye\r\n'); }
        else socket.write('250 OK\r\n');
      }
    });
  });
  await new Promise(resolve => smtp.listen(0, '127.0.0.1', resolve));
  Object.assign(process.env, { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_FROM: 'test@example.test', SMTP_ALLOW_NO_AUTH: 'true' });
  delete process.env.SMTP_USER; delete process.env.SMTP_PASS;
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await User.create({ _id: id, name: 'OTP isolated test', email, password });
  app.set('trust proxy', true);
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const post = async (route, body) => { const response = await fetch(base + route, { method:'POST', headers:{'Content-Type':'application/json', 'X-Forwarded-For':ip}, body:JSON.stringify(body) }); return { status:response.status, json:await response.json() }; };
  const requested = await post('/auth/password-resets', { email });
  assert.equal(requested.status, 200);
  assert.match(mail, /text\/html/i);
  const otp = mail.match(/\b\d{6}\b/)?.[0]; assert.ok(otp, 'Test mail contains a six-digit OTP');
  const challenge = await EmailChallenge.findById(requested.json.data.challengeId);
  assert.ok(challenge); assert.notEqual(challenge.codeHash, otp); assert.equal(challenge.codeHash.length, 64);
  assert.equal((await post('/auth/password-resets', { email })).status, 429);
  assert.equal((await post('/auth/password-resets', { email:missing })).status, 200);
  assert.equal((await post('/auth/password-resets/verify', { challengeId:challenge.id, code:'not-a-code' })).status, 400);
  const verified = await post('/auth/password-resets/verify', { challengeId:challenge.id, code:otp }); assert.equal(verified.status, 200);
  assert.equal((await post('/auth/password-resets/verify', { challengeId:challenge.id, code:otp })).status, 400);
  const newPassword = crypto.randomBytes(16).toString('hex');
  assert.equal((await post('/auth/password-resets/complete', { resetToken:verified.json.data.resetToken, newPassword, confirmPassword:newPassword })).status, 200);
  assert.equal((await post('/auth/password-resets/complete', { resetToken:verified.json.data.resetToken, newPassword, confirmPassword:newPassword })).status, 400);
  assert.equal((await post('/auth/login', { email, password:newPassword })).status, 200);
  console.log('PASS real HTTP, isolated MongoDB and local SMTP transport: HTML, hashed six-digit OTP, cooldown, generic response, one-use reset and new login');
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  for (const socket of sockets) socket.destroy();
  if (smtp) await new Promise(resolve => smtp.close(resolve));
  if (mongoose.connection.readyState === 1) {
    await AuthSession.deleteMany({ user:id }); await EmailChallenge.deleteMany({ user:id }); await User.deleteOne({ _id:id });
    const prefixes = [`send-ip:${ip}`, `verify:${ip}`, `send-email:${email}`, `send-email:${missing}`].map(hashSecret);
    await AuthRateLimit.deleteMany({ $or:[...prefixes.map(prefix => ({ _id:{ $regex:`^${prefix}:` } })), { _id:{ $in:[`cooldown:${hashSecret(email)}`, `cooldown:${hashSecret(missing)}`] } }] });
  }
  await mongoose.disconnect();
}
