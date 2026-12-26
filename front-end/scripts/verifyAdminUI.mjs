// Auth UI tests with intercepted API contracts; never writes to MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/admin-ui/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-auth-ui-'));
const user = { id: 'auth-ui-test', name: 'Người dùng kiểm thử', email: 'ui@example.test', role: 'user', isActive: true };
const calls = [], exceptions = [];

let signedUser = user;
let rows = [{id:"target",name:"Người dùng thử",email:"target@example.test",role:"user",isActive:true,createdAt:"2026-01-01"}];
function respond(request) {
  const url = new URL(request.url), route = url.pathname.slice(url.pathname.indexOf('/api') + 4);
  const body = request.postData ? JSON.parse(request.postData) : {};
  calls.push({ method: request.method, route });
  if (route === '/auth/refresh') return { success: false, message: 'Phiên hết hạn' };
  if (route === '/auth/logout') return { success: true, data: null };
  if (route === '/settings') return { success: true, data: { settings: { theme:'light', accent:'blue', currency:'VND', locale:'vi-VN', grouping:true, symbolPosition:'after', pageSize:10, notifications:{ budgetWarning:true, budgetExceeded:true, goalCompleted:true, reminder:true } } } };
  if (route === '/admin/dashboard') return {success:true,data:{dashboard:{totalUsers:2,activeUsers:1,inactiveUsers:1,totalTransactions:12}}};
  if (route === '/admin/users') return {success:true,data:{users:rows}};
  if (route === '/admin/users/target/status') { rows[0].isActive=body.isActive; return {success:true,data:{user:rows[0]}}; }
  if (route === '/admin/users/target' && request.method === 'DELETE') {rows=[];return {success:true};}
  if (route === '/auth/login' || route === '/auth/register') {

    if (body.email === 'error@example.test') return { success: false, message: 'Thông tin không hợp lệ' };
    signedUser={...user, role:body.email === 'admin@example.test'?'admin':'user'};
    return {success:true,data:{user:signedUser,token:'contract-test-token'}};
  }
  if (route === '/auth/profile') return { success: true, data: { user:signedUser } };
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
  const wait = async (expression) => { for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); } throw new Error(`Condition failed: ${expression}`); };
  const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fill = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });


  await send('Page.navigate',{url:origin+'/admin/login'});await wait('Boolean(document.querySelector(".admin-login-card"))');
  assert.equal(await evaluate('document.querySelector("input[name=email]").placeholder'),'Nhập email quản trị');
  assert.equal(await evaluate('document.querySelector("input[name=password]").value'),'');
  const adminSubmit=()=>evaluate('document.querySelector(".admin-login-form").requestSubmit()');
  await fill('input[name=email]','ui@example.test');await fill('input[name=password]','test-password');await delay(150);await adminSubmit();await wait('Boolean(document.querySelector(".admin-login-error"))');
  assert.equal(await evaluate('localStorage.getItem("pfm_token")'),null);
  for(const width of [1440,768,390,320]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(200);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".admin-login-card")).backgroundColor'),'rgb(255, 255, 255)');await shot('login-'+width);
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await fill('input[name=email]','admin@example.test');await delay(150);await adminSubmit();await wait('location.pathname === "/admin/dashboard"');await wait('Boolean(document.querySelector(".admin-chart"))');await delay(600);await shot('dashboard');
  await click('a[href="/admin/users"]');await wait('Boolean(document.querySelector("table"))');
  await fill('input[type=search]','absent');await wait('!document.querySelector("table")');await fill('input[type=search]','target@example');await wait('Boolean(document.querySelector("table"))');
  await click('[title="Xem chi tiết"]');await wait('Boolean(document.querySelector(".admin-user-details"))');await evaluate('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))');await wait('!document.querySelector("[role=dialog]")');
  await click('[title="Sửa"]');await wait('Boolean(document.querySelector("[role=dialog]"))');assert.equal(await evaluate('document.querySelectorAll("[role=dialog] input[type=password]").length'),0);await evaluate('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))');await wait('!document.querySelector("[role=dialog]")');
  const toggle=()=>evaluate('Array.from(document.querySelectorAll("tbody button")).find(b=>["Khóa","Mở"].includes(b.textContent.trim())).click()');
  for(const state of [false,true]){await toggle();await wait('Boolean(document.querySelector(".admin-modal-actions"))');await click('.admin-modal-actions button:last-child');await wait('!document.querySelector("[role=dialog]") && Boolean(document.querySelector("table"))');assert.equal(rows[0].isActive,state);}
  for(const width of [1440,768,390,320]){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(250);assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'users overflow '+width);await shot('users-'+width);}
  await click('[title="Xóa"]');await wait('Boolean(document.querySelector(".admin-modal-actions"))');await click('.admin-modal-actions button:last-child');await wait('!document.querySelector("table") && !document.querySelector("[role=dialog]")');assert.equal(rows.length,0);
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await click('.admin-sidebar-bottom button');await wait('location.pathname === "/admin/login"');assert.equal(await evaluate('localStorage.getItem("pfm_token")'),null);
  assert.equal(exceptions.length,0,exceptions.join('\n'));
  assert.ok(calls.some(c=>c.method==='PATCH'&&c.route.endsWith('/status')));assert.ok(calls.some(c=>c.method==='DELETE'));
  await fs.writeFile(path.join(artifacts,'result.json'),JSON.stringify({status:'PASS',mode:'Browser API fixtures; no MongoDB writes',checks:['admin login and regular user rejected','search and details','lock/unlock/delete requests and refresh','logout','responsive 320/390/768/1440','light in dark preference','no console errors'],calls},null,2));
  console.log('PASS Admin login/role guard/search/details/lock/unlock/delete/logout/responsive/console (API fixtures)');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-auth-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}

