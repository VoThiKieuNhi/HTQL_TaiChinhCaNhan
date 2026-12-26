// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/management/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-management-ui-'));
const user = { id: 'ui-test', name: 'Tài khoản kiểm thử', email: 'ui@example.test', role: 'user', isActive: true, createdAt: '2024-09-21T00:00:00Z' };
const names = ['Lương', 'Thưởng', 'Thu nhập khác', 'Hoàn tiền', 'Ăn uống', 'Mua sắm', 'Đi lại', 'Hóa đơn', 'Giải trí', 'Sức khỏe', 'Học tập', 'Khác'];
let categories = names.map((name, index) => ({ id: `c${index}`, name, type: index < 4 ? 'income' : 'expense', transactionCount: 2 }));
const date = new Date();
const month = date.getMonth() + 1, year = date.getFullYear();
const period = `${year}-${String(month).padStart(2, '0')}`;
const transactions = categories.flatMap((category, index) => [3, 12].map((day) => ({ id: `t${index}-${day}`, category, type: category.type, amount: (index + 1) * 110000, date: `${period}-${String(day).padStart(2, '0')}T08:00:00+07:00`, note: category.name })));
let budgets = categories.filter((item) => item.type === 'expense').slice(0, 5).map((item, index) => ({ _id: `b${index}`, categoryId: item.id, categoryName: item.name, amountLimit: (index + 2) * 700000, month, year }));
const calls = [], exceptions = [];
let lastProfilePayload;
function respond(request) {
  const url = new URL(request.url), route = url.pathname.slice(url.pathname.indexOf('/api') + 4);
  const method = request.method, body = request.postData ? JSON.parse(request.postData) : {};
  calls.push({ method, route });
  if (route === '/auth/profile') {
    if (method === 'PUT') { lastProfilePayload = body; Object.assign(user, { name: body.name, email: body.email }); }
    return { success: true, data: { user } };
  }
  if (route.startsWith('/categories')) {
    const id = route.split('/')[2];
    if (method === 'POST') categories.push({ ...body, id: `c${Date.now()}`, transactionCount: 0 });
    if (method === 'PUT') Object.assign(categories.find((item) => item.id === id), body);
    if (method === 'DELETE') categories = categories.filter((item) => item.id !== id);
    return { success: true, data: { categories: categories.filter((item) => !url.searchParams.get('type') || item.type === url.searchParams.get('type')) } };
  }
  if (route === '/transactions') return { success: true, data: { transactions: Number(url.searchParams.get('month')) === month && Number(url.searchParams.get('year')) === year ? transactions.filter((item) => !url.searchParams.get('type') || item.type === url.searchParams.get('type')) : [] } };
  if (route === '/budgets') {
    if (method === 'POST') {
      const existing = budgets.find((item) => item.categoryId === body.categoryId && item.month === body.month && item.year === body.year);
      if (existing) Object.assign(existing, body);
      else budgets.push({ ...body, _id: `b${Date.now()}`, categoryName: categories.find((item) => item.id === body.categoryId)?.name || 'Hạn mức tổng tháng' });
    }
    return { success: true, data: budgets.filter((item) => method === 'POST' || (item.month === Number(url.searchParams.get('month')) && item.year === Number(url.searchParams.get('year')))).map((item) => ({ ...item, totalSpent: transactions.filter((tx) => tx.type === 'expense' && (!item.categoryId || item.categoryId === tx.category.id)).reduce((sum, tx) => sum + tx.amount, 0) })) };
  }
  throw new Error(`Unexpected API: ${method} ${route}`);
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
        await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }], body: Buffer.from(body).toString('base64') });
      } catch (error) { exceptions.push(error.message); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
    }
  });
  await send('Runtime.enable'); await send('Page.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('pfm_token','ui-contract-test'); localStorage.setItem('pfm_user',${JSON.stringify(JSON.stringify(user))}); localStorage.setItem('pfm_theme','dark');` });
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
  const wait = async (expression) => { for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); } throw new Error(`Condition failed: ${expression}`); };
  const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".manage-page")) && !document.querySelector(".manage-empty[role=status]")'); await delay(400); };
  const submit = () => evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });
  if (!process.argv.includes('--visual')) {
  await navigate('/categories');
  assert.equal(await evaluate('document.querySelectorAll(".manage-category-card").length'), 12);
  await click('.manage-add-category'); await fill('#category-name', 'Danh mục kiểm thử'); await submit();
  await wait('!document.querySelector("[role=dialog]") && Array.from(document.querySelectorAll(".manage-category-card h3")).some(el => el.textContent === "Danh mục kiểm thử")');
  await click('[aria-label="Sửa Danh mục kiểm thử"]'); await fill('#category-name', 'Danh mục đã sửa'); await submit();
  await wait('!document.querySelector("[role=dialog]") && Array.from(document.querySelectorAll(".manage-category-card h3")).some(el => el.textContent === "Danh mục đã sửa")');
  await click('[aria-label="Xóa Danh mục đã sửa"]'); await wait('!Array.from(document.querySelectorAll(".manage-category-card h3")).some(el => el.textContent === "Danh mục đã sửa") && document.querySelectorAll(".manage-category-card").length === 12');
  await click('.manage-type-pills .income'); assert.equal(await evaluate('document.querySelectorAll(".manage-category-card").length'), 4);
  await click('.manage-type-pills .income');
  await fill('[aria-label="Tìm kiếm danh mục"]', 'Lương'); await evaluate('document.querySelector(".finance-search").requestSubmit()');
  await wait('document.querySelectorAll(".manage-category-card").length === 1');
  console.log('PASS categories: create, read, update, delete, type filter, search (intercepted API contract)');
  await navigate('/budgets'); await click('.manage-toolbar .manage-primary');
  await fill('#budget-category', 'c4'); await fill('#budget-limit', '900000'); await submit();
  await wait('!document.querySelector("[role=dialog]") && Boolean(document.querySelector(".manage-status.over"))');
  await click('[aria-label="Chỉnh hạn mức Ăn uống"]'); assert.equal(await evaluate('document.querySelector("#budget-limit").value'), '900000');
  await fill('#budget-limit', '1300000'); await submit(); await wait('!document.querySelector("[role=dialog]")');
  await click('.manage-toolbar .manage-primary'); await fill('#budget-limit', '20000000'); await submit(); await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("20.000.000")');
  await fill('[aria-label="Tháng ngân sách"]', '2020-01'); await wait('document.body.innerText.includes("Chưa thiết lập ngân sách tháng này")');
  await fill('[aria-label="Tháng ngân sách"]', period); await wait('Boolean(document.querySelector(".manage-budget-table"))');
  console.log('PASS budgets: category/total save, edit, over/near states, period change, empty charts');
  await navigate('/profile'); await wait('Boolean(document.querySelector("#profile-name"))');
  assert.equal(await evaluate('document.querySelectorAll(".manage-profile-fields input:disabled").length'), 5);
  await fill('#profile-name', 'Hồ sơ đã cập nhật'); await evaluate('document.querySelector(".manage-profile-form").requestSubmit()');
  await wait('document.querySelector(".manage-profile-intro h2").textContent === "Hồ sơ đã cập nhật"');
  assert.deepEqual(Object.keys(lastProfilePayload).sort(), ['email', 'name']);
  await fill('#profile-name', 'Hủy nội dung'); await click('.manage-profile-form .manage-secondary'); assert.equal(await evaluate('document.querySelector("#profile-name").value'), 'Hồ sơ đã cập nhật');
  await fill('#profile-currentPassword', 'current-test'); await fill('#profile-newPassword', 'new-test-password'); await fill('#profile-confirmPassword', 'different');
  await evaluate('document.querySelector(".manage-profile-form").requestSubmit()'); await wait('document.body.innerText.includes("Mật khẩu xác nhận không khớp")');
  await click('[aria-label="Hiện mật khẩu hiện tại"]'); assert.equal(await evaluate('document.querySelector("#profile-currentPassword").type'), 'text');
  await fill('#profile-confirmPassword', 'new-test-password'); await evaluate('document.querySelector(".manage-profile-form").requestSubmit()');
  await wait('document.querySelector("#profile-currentPassword").value === ""');
  assert.deepEqual(Object.keys(lastProfilePayload).sort(), ['currentPassword', 'email', 'name', 'newPassword']);
  console.log('PASS profile: load, update, cancel, supported fields only, password validation/toggle/payload');
  }
  for (const route of ['/categories', '/budgets', '/profile']) {
    await navigate(route);
    for (const width of [1536, 1280, 768, 390]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 1024, deviceScaleFactor: 1, mobile: false }); await delay(450);
      if (!await evaluate('document.documentElement.scrollWidth <= innerWidth')) {
        await shot(`${route.slice(1)}-${width}-overflow`);
        console.log(await evaluate('Array.from(document.querySelectorAll("body *")).filter(el => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest(".manage-table-scroll")).slice(0,40).map(el => ({tag:el.tagName,cls:typeof el.className === "string" ? el.className : "svg",width:el.getBoundingClientRect().width,right:el.getBoundingClientRect().right,position:getComputedStyle(el).position,overflow:getComputedStyle(el).overflow}))'));
        assert.fail(`Overflow: ${route} ${width}`);
      }
      assert.equal(await evaluate('getComputedStyle(document.querySelector(".manage-panel")).backgroundColor'), 'rgb(255, 255, 255)');
      await shot(`${route.slice(1)}-${width}`);
    }
  }
  assert.equal(exceptions.length, 0, exceptions.join('\n'));
  await fs.writeFile(path.join(artifacts, 'result.json'), JSON.stringify({ status: 'PASS', mode: 'browser API contract fixtures; no MongoDB access', checks: ['category CRUD/filter/search', 'budget create/edit/period/empty', 'profile save/cancel/password/unsupported fields', '3 routes x 4 widths, dark preference remains light', 'no console errors or runtime exceptions'], requests: calls }, null, 2));
  console.log(`PASS 12 responsive/light checks, no console errors; ${calls.length} intercepted requests; NO database writes`);
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-management-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}
