// Auth UI tests with intercepted API contracts; never writes to MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/auth/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-auth-ui-'));
let user = { id: 'auth-ui-test', name: 'Người dùng kiểm thử', email: 'ui@example.test', role: 'user', isActive: true };
const calls = [], exceptions = [];
let lastPayload;
function respond(request) {
  const url = new URL(request.url), route = url.pathname.slice(url.pathname.indexOf('/api') + 4);
  const body = request.postData ? JSON.parse(request.postData) : {};
  calls.push({ method: request.method, route });
  if (route === '/auth/refresh') return { success: false, message: 'Phiên hết hạn' };
  if (route === '/auth/logout') return { success: true, data: null };
  if (route === '/settings') return { success: true, data: { settings: { theme: 'light', accent: 'blue', currency: 'VND', locale: 'vi-VN', grouping: true, symbolPosition: 'after', pageSize: 10, notifications: { budgetWarning: true, budgetExceeded: true, goalCompleted: true, reminder: true } } } };
  if (route === '/notifications') return { success: true, data: { notifications: [], unreadCount: 0, total: 0 } };
  if (route === '/auth/password-resets') return { success: true, message: 'Nếu email đủ điều kiện, bạn sẽ nhận được hướng dẫn.', data: { challengeId: 'test-challenge', resendAfter: 60 } };
  if (route === '/auth/password-resets/verify') return { success: true, data: { resetToken: 'test-grant' } };
  if (route === '/auth/password-resets/complete') return { success: true, data: null };
  if (route === '/auth/login' || route === '/auth/register') {
    lastPayload = body;
    if (body.email === 'error@example.test') return { success: false, message: 'Thông tin không hợp lệ' };
    return { success: true, data: { user: { ...user, role: body.email === 'admin@example.test' ? 'admin' : 'user' }, token: 'contract-test-token' } };
  }
  if (route === '/auth/profile') { if (request.method === 'PUT') user = { ...user, ...body }; return { success: true, data: { user } }; }
  if (route === '/budgets') return { success: true, data: [] };
  return { success: true, data: { dashboard: { balance: 0 }, monthly: [], transactions: [], goals: [] } };
}
const server = http.createServer(async (req, res) => {
  try {
    let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!path.extname(file)) file = path.join(root, 'index.html');
    res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.svg') ? 'image/svg+xml' : 'text/html');
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ws;
try {
  let port;
  for (let i = 0; i < 60; i++) { try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; } catch { await delay(250); } }
  assert.ok(port, 'Headless Edge did not start');
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  ws = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let next = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++next, timer = setTimeout(() => reject(new Error(`CDP timeout: ${method}`)), 15000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', async (event) => {
    const message = JSON.parse(event.data);
    if (message.id) { const item = pending.get(message.id); if (item) { clearTimeout(item.timer); pending.delete(message.id); message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result); } return; }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') exceptions.push(message.params.args.map((item) => item.value || item.description).join(' '));
    if (message.method === 'Page.javascriptDialogOpening') await send('Page.handleJavaScriptDialog', { accept: true });
    if (message.method === 'Fetch.requestPaused') {
      const { request, requestId } = message.params;
      try {
        const body = request.method === 'OPTIONS' ? '' : JSON.stringify(respond(request));
        await send('Fetch.fulfillRequest', { requestId, responseCode: body && JSON.parse(body).success === false ? 400 : 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: origin }, { name: 'Access-Control-Allow-Credentials', value: 'true' }, { name: 'Access-Control-Allow-Headers', value: 'content-type,authorization,accept' }, { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PUT,PATCH,DELETE,OPTIONS' }], body: Buffer.from(body).toString('base64') });
      } catch (error) { exceptions.push(error.message); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
    }
  });
  await send('Runtime.enable'); await send('Page.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.clear(); localStorage.setItem('pfm_theme','dark');` });
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
  const wait = async (expression) => { for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); } console.log({ exceptions, calls: calls.slice(-10), body: await evaluate('document.body.innerText.slice(0,1000)') }); throw new Error(`Condition failed: ${expression}`); };
  const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".auth-card"))'); await delay(400); };
  const submit = () => evaluate('document.querySelector(".auth-form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });

  await navigate('/login');
  assert.ok(await evaluate('Boolean(document.querySelector(".auth-google-identity"))'));
  await submit(); assert.equal(calls.filter(c => c.route === '/auth/login').length, 0);
  await fill('input[name=email]', 'error@example.test'); await fill('input[name=password]', 'password-test'); await submit();
  await wait('Boolean(document.querySelector(".auth-form-error"))');
  await fill('input[name=email]', 'admin@example.test'); await submit();
  await wait('document.querySelector(".auth-form-error")?.textContent.includes("Admin")');
  assert.equal(await evaluate('localStorage.getItem("pfm_token")'), null);
  await fill('input[name=email]', 'ui@example.test');
  await click('[aria-label="Hiện mật khẩu"]'); assert.equal(await evaluate('document.querySelector("input[name=password]").type'), 'text');
  await submit(); await wait('location.pathname === "/dashboard"');
  assert.deepEqual(lastPayload, { email: 'ui@example.test', password: 'password-test', rememberMe: false });
  assert.equal(await evaluate('localStorage.getItem("pfm_token")'), null);
  console.log('PASS login: required fields, API failure, admin guard, password visibility, payload, token and redirect');
  await click('a[href="/profile"]'); await wait('Boolean(document.querySelector("#profile-birthday"))');
  await fill('#profile-name', 'Tên đã cập nhật'); await fill('#profile-birthday', '1995-08-15'); await fill('#profile-phone', '0901234567'); await fill('#profile-address', 'Địa chỉ kiểm thử'); await fill('#profile-occupation', 'Kỹ sư'); await fill('#profile-estimatedIncome', '2500000');
  await shot('avatar-source'); const dom = await send('DOM.getDocument'); const input = await send('DOM.querySelector', { nodeId: dom.root.nodeId, selector: '.profile-page input[type=file]' });
  await send('DOM.setFileInputFiles', { nodeId: input.nodeId, files: [path.join(artifacts, 'avatar-source.png')] }); await wait('Boolean(document.querySelector(".profile-page img[alt]"))');
  await evaluate('document.querySelector(".manage-profile-form").requestSubmit()'); await wait('document.querySelector(".manage-profile-summary")?.textContent.includes("Địa chỉ kiểm thử")');
  assert.equal(user.estimatedIncome, 2500000); assert.equal(user.birthday, '1995-08-15');
  assert.ok(user.avatar.startsWith('data:image/png;base64,')); await wait('Boolean(document.querySelector(".finance-avatar img"))');
  const { sanitizeAvatar } = await import('../../back-end/src/utils/avatarPng.js'); assert.ok(sanitizeAvatar(user.avatar).startsWith('data:image/png;base64,'));
  await fill('#profile-name', 'Không lưu'); await evaluate('Array.from(document.querySelectorAll(".manage-form-actions button")).find(button => button.textContent === "Hủy").click()');
  assert.equal(await evaluate('document.querySelector("#profile-name").value'), 'Tên đã cập nhật');
  console.log('PASS profile fields, summary synchronization and cancel against API fixture');
  await navigate('/register');
  await fill('input[name=name]', 'Người dùng kiểm thử'); await fill('input[name=email]', 'ui@example.test');
  await fill('input[name=password]', '123'); await fill('input[name=confirmPassword]', '456'); await click('.auth-terms input'); await submit();
  await wait('document.querySelector(".auth-form-error")?.textContent.includes("không khớp")');
  await fill('input[name=confirmPassword]', '123'); await submit(); await wait('document.querySelector(".auth-form-error")?.textContent.includes("6 ký tự")');
  await fill('input[name=password]', 'password-test'); await fill('input[name=confirmPassword]', 'password-test');
  await click('.auth-terms input'); await submit(); assert.equal(calls.filter(c => c.route === '/auth/register').length, 0);
  await click('.auth-terms input'); await fill('input[name=name]', '   '); await submit(); await wait('document.querySelector(".auth-form-error")?.textContent.includes("họ và tên")');
  await fill('input[name=name]', 'Người dùng kiểm thử'); await fill('input[name=email]', 'error@example.test'); await submit(); await wait('document.querySelector(".auth-form-error")?.textContent.includes("Thông tin không hợp lệ")');
  await fill('input[name=email]', 'ui@example.test'); await submit(); await wait('location.pathname === "/dashboard"');
  assert.deepEqual(Object.keys(lastPayload).sort(), ['email','name','password']);
  console.log('PASS register: name, password rules, confirmation, required terms, API failure, unchanged payload and redirect');
  await navigate('/forgot-password');
  await fill('input[type=email]', 'ui@example.test'); await submit();
  await wait('Boolean(document.querySelector("input[inputmode=numeric]"))');
  await fill('input[inputmode=numeric]', '123456'); await evaluate('document.querySelectorAll(".auth-form")[1].requestSubmit()');
  await wait('Boolean(document.querySelector("input[autocomplete=new-password]"))');
  const resetFields = await evaluate('Array.from(document.querySelectorAll("input[autocomplete=new-password]")).map(el => el.id)');
  await fill('[id="'+resetFields[0]+'"]', 'new-password'); await fill('[id="'+resetFields[1]+'"]', 'new-password'); await submit();
  await wait('document.body.innerText.includes("Đã đổi mật khẩu")');
  console.log('PASS forgot password UI stages against intercepted API fixture');
  for (const route of ['/login', '/register']) {
    await navigate(route);
    for (const width of [1536, 1024, 768, 390, 320]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 1024, deviceScaleFactor: 1, mobile: false }); await delay(250);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), route + ' overflow ' + width);
      assert.ok(await evaluate('(() => { const style = getComputedStyle(document.querySelector(".auth-card")); return style.backgroundImage !== "none" || style.backgroundColor !== "rgba(0, 0, 0, 0)"; })()'), 'auth card should have a visible background');
      await shot(route.slice(1) + '-' + width);
    }
  }
  await send('Page.navigate', {url: origin + '/admin/login'}); await wait('Boolean(document.querySelector("input[name=email]"))');
  assert.equal(await evaluate('Boolean(document.querySelector(".auth-page"))'), false);
  assert.equal(exceptions.length, 0, exceptions.join('\n'));
  await fs.writeFile(path.join(artifacts,'result.json'), JSON.stringify({status:'PASS', mode:'Intercepted API contract; no database writes', checks:['login/register validation and API error handling','payload, token and redirect','admin login unchanged','10 responsive/light checks','no console errors'], requests:calls},null,2));
  console.log('PASS 10 responsive/light checks, admin unchanged, no console errors');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-auth-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}

