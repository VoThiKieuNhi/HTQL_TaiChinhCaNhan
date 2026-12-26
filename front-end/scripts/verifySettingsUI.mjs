// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/settings/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-settings-ui-'));
const user = {id:'expense-ui',name:'Kiểm thử chi tiêu',email:'ui@example.test',role:'user',isActive:true};


let settings={theme:'light',accent:'blue',currency:'VND',locale:'vi-VN',grouping:true,symbolPosition:'after',pageSize:10,notifications:{budgetWarning:true,budgetExceeded:true,goalCompleted:true,reminder:true}};
let notices=[{_id:'notice1',message:'Chi tiêu đã đạt 80% ngân sách',href:'/budgets',createdAt:new Date().toISOString(),readAt:null}];
const calls=[],exceptions=[];
function respond(request){const route=new URL(request.url).pathname.split('/api')[1];calls.push({method:request.method,route});
if(route==='/settings'){if(request.method==='PATCH')settings={...settings,...JSON.parse(request.postData)};return {success:true,data:{settings}};}
if(route.startsWith('/notifications')){if(request.method==='PATCH')notices=notices.map(n=>({...n,readAt:new Date().toISOString()}));if(request.method==='DELETE')notices=[];return {success:true,data:{notifications:notices,unreadCount:notices.filter(n=>!n.readAt).length,total:notices.length}};}
if(route==='/users/me')return {success:true,data:null};if(route==='/auth/profile')return {success:true,data:{user}};if(route==='/transactions')return {success:true,data:{transactions:Array.from({length:25},(_,i)=>({id:String(i),type:'income',amount:100,note:'test',category:{name:'Lương'},date:'2026-10-01'}))}};if(route==='/categories')return {success:true,data:{categories:[]}};throw new Error(route);}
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
        await send('Fetch.fulfillRequest', { requestId, responseCode: body && JSON.parse(body).success === false ? 500 : 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }], body: Buffer.from(body).toString('base64') });
      } catch (error) { exceptions.push(error.message); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
    }
  });
  await send('Runtime.enable'); await send('Page.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('pfm_token','ui-contract-test'); localStorage.setItem('pfm_user',${JSON.stringify(JSON.stringify(user))}); localStorage.setItem('pfm_theme','dark');` });
  const evaluate = async (expression) => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text); return result.result.value; };
  const wait = async (expression) => { for (let i = 0; i < 250; i++) { if (await evaluate(expression)) return; await delay(100); } console.log({exceptions, calls: calls.slice(-10), body: await evaluate(`document.body.innerText.slice(0,1200)`) }); throw new Error(`Condition failed: ${expression}`); };
  const clickNow = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const click = async (selector) => { await clickNow(selector); await delay(150); };
  const fillNow = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  const fill = async (selector, value) => { await fillNow(selector, value); await delay(150); };
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".finance-page, .transaction-page")) && !document.querySelector(".goals-page [role=status]")'); await delay(400); };
  const submit = () => evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });

  const field = async (label,value) => { const selector=await evaluate('Array.from(document.querySelectorAll("[role=dialog] label")).filter(el => el.textContent === '+JSON.stringify(label)+').map(el => "#"+CSS.escape(el.htmlFor))[0]'); await fill(selector,value); };



  await navigate('/settings');
  const saveSettings=async()=>{await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent === "Lưu cài đặt").click()');await delay(350);};
  await fill('[aria-label="Số dòng mặc định"]','5');await saveSettings();
  assert.equal(settings.pageSize,5);
  await navigate('/history');await wait('document.querySelectorAll(".tx-description").length === 5');
  await navigate('/settings');assert.equal(await evaluate('document.querySelector(".settings-card:nth-child(3) select").value'),'5');
  await fill('.settings-card:nth-child(1) select','dark');await saveSettings();await wait('document.documentElement.classList.contains("dark")');
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".settings-card")).backgroundColor'),'rgb(255, 255, 255)');
  await shot('settings-dark');
  for(const accent of ['green','purple','pink','blue']){await fill('.settings-card:nth-child(1) label:nth-child(3) select',accent);await saveSettings();assert.equal(await evaluate('document.documentElement.dataset.accent'),accent);}
  await fill('.settings-card:nth-child(1) select','system');await saveSettings();
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});await wait('document.documentElement.classList.contains("dark")');
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});await wait('document.documentElement.classList.contains("light")');
  await fill('.settings-card:nth-child(2) select','USD');await wait('document.querySelector(".settings-money").textContent.includes("$")');await saveSettings();await wait('document.querySelector(".currency-notice")?.textContent.includes("chưa được quy đổi")');
  await fill('.settings-card:nth-child(2) select','EUR');await saveSettings();await navigate('/settings');assert.equal(settings.currency,'EUR');
  await fill('.settings-card:nth-child(2) select','VND');await fill('.settings-card:nth-child(1) select','light');await saveSettings();
  await click('.notification-dropdown summary');await wait('document.querySelectorAll(".notification-list article").length === 1');
  await evaluate('Array.from(document.querySelectorAll(".notification-list button")).find(b=>b.textContent === "Đã đọc").click()');await wait('!document.querySelector(".notification-count")');
  await evaluate('Array.from(document.querySelectorAll(".notification-list button")).find(b=>b.textContent === "Xóa").click()');await wait('document.querySelector(".notification-list").textContent.includes("Chưa có thông báo")');await click('.notification-dropdown summary');
  const fieldSettings=async(label,value)=>{const selector=await evaluate('Array.from(document.querySelectorAll("label")).filter(el=>el.textContent === '+JSON.stringify(label)+').map(el=>"#"+CSS.escape(el.htmlFor))[0]');await fill(selector,value);};
  await fieldSettings('Mật khẩu hiện tại','old-password');await fieldSettings('Mật khẩu mới','new-password');await fieldSettings('Xác nhận mật khẩu mới','mismatch');await evaluate('document.querySelector(".settings-password").requestSubmit()');await wait('document.body.innerText.includes("Mật khẩu xác nhận không khớp")');
  assert.ok(!calls.some(c=>c.method==='PUT'));
  await fieldSettings('Xác nhận mật khẩu mới','new-password');await evaluate('document.querySelector(".settings-password").requestSubmit()');await wait('document.body.innerText.includes("Đã đổi mật khẩu thành công")');assert.ok(calls.some(c=>c.method==='PUT'));
  const downloads=path.join(artifacts,'downloads');await fs.mkdir(downloads,{recursive:true});await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Xuất giao dịch Excel")).click()');await wait('document.body.innerText.includes("Đã tạo file Excel")');
  let file;for(let i=0;i<50;i++){file=(await fs.readdir(downloads)).find(f=>f.endsWith('.xlsx'));if(file)break;await delay(100);}assert.ok(file);
  for(const width of [1536,768,390]){await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(350);assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));await shot('settings-'+width);}
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent === "Xóa tài khoản").click()');await wait('Boolean(document.querySelector("[role=dialog]"))');
  await field('Mật khẩu hiện tại','new-password');await field('Nhập XÓA để xác nhận','NO');assert.equal(await evaluate('document.querySelector("[role=dialog] button[type=submit]").disabled'),true);
  await field('Nhập XÓA để xác nhận','XÓA');await submit();await wait('location.pathname === "/login"');assert.equal(await evaluate('localStorage.getItem("pfm_token")'),null);
  assert.equal(exceptions.length,0,exceptions.join('\n'));console.log('PASS settings persistence, transaction page size, password confirmation/API, Excel, responsive, console');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-settings-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}







