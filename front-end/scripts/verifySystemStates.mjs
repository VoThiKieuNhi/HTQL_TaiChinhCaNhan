// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/system-states/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-state-audit-'));
const user = {id:'expense-ui',name:'Kiểm thử chi tiêu',email:'ui@example.test',role:'user',isActive:true};



let scenario='empty',pageRoute='/dashboard',profileCalls=0;
const calls=[],exceptions=[];
function respond(request){
 const route=new URL(request.url).pathname.split('/api')[1];calls.push({method:request.method,route});
 if(route==='/auth/profile'){profileCalls++;if(scenario==='error' && pageRoute==='/profile' && profileCalls>1)return {success:false,message:'Không thể tải dữ liệu kiểm thử'};return {success:true,data:{user:{...user,role:pageRoute.startsWith('/admin')?'admin':'user'}}};}
 if(scenario==='error')return {success:false,message:'Không thể tải dữ liệu kiểm thử'};
 if(route==='/dashboard')return {success:true,data:{dashboard:{totalIncome:0,totalExpense:0,balance:0,transactionCount:0}}};
 if(route==='/admin/dashboard')return {success:true,data:{dashboard:{totalUsers:0,activeUsers:0,inactiveUsers:0,totalTransactions:0}}};
 if(route==='/admin/users')return {success:true,data:{users:scenario==='search'?[{...user,name:'Tài khoản kiểm tra tìm kiếm',email:'search@example.test',role:'user',createdAt:'2026-10-01'}]:[]}};
 if(route==='/budgets')return {success:true,data:[]};
 const keys={'/transactions':'transactions','/categories':'categories','/goals':'goals','/statistics/monthly':'monthly','/statistics/categories':'categories'};
 if(keys[route])return {success:true,data:{[keys[route]]:[]}};
 throw new Error('Unexpected API '+route);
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
        if(scenario==='loading' && !request.url.includes('/auth/profile'))await delay(1500);
        const body = request.method === 'OPTIONS' ? '' : JSON.stringify(respond(request));
        await send('Fetch.fulfillRequest', { requestId, responseCode: body && JSON.parse(body).success === false ? 500 : 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }], body: Buffer.from(body).toString('base64') });
      } catch (error) { if (!/Invalid InterceptionId/.test(error.message)) exceptions.push(error.message); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }).catch(() => {}); }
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




  const results=[];
  for(const route of ['/dashboard','/transactions','/income','/expenses','/categories','/budgets','/reports','/history','/goals','/profile','/settings','/admin/dashboard','/admin/users']){
    pageRoute=route;profileCalls=0;scenario='loading';await send('Page.navigate',{url:origin+route});
    if(!['/profile','/settings'].includes(route))await wait('Boolean(document.querySelector("main [role=status], .dashboard-skeleton, main .animate-spin"))');
    await wait('Boolean(document.querySelector("main")) && !document.querySelector("main [role=status], .dashboard-skeleton, main .animate-spin")');scenario='empty';
    assert.ok(await evaluate('Boolean(document.querySelector("main"))'));
    for(const width of [1536,768,390]){await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(100);assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'Overflow '+route+' '+width);}
    await shot(route.replaceAll('/','-')+'-empty');
    if(route!=='/settings'){
      scenario='error';profileCalls=0;await send('Page.navigate',{url:origin+route});await wait('Boolean(document.querySelector("main [role=alert]"))');
    }
    results.push({route,loading:!['/profile','/settings'].includes(route)?'PASS':'account initialization',empty:'PASS or not applicable to account form',error:route==='/settings'?'covered in settings form tests':'PASS',responsive:'PASS'});
  }

  pageRoute='/admin/users';profileCalls=0;scenario='search';await send('Page.navigate',{url:origin+pageRoute});await wait('document.querySelectorAll("tbody tr").length === 1');
  await fill('input[placeholder="Tìm theo tên hoặc email..."]','search@example.test');assert.equal(await evaluate('document.querySelectorAll("tbody tr").length'),1);
  await fill('input[placeholder="Tìm theo tên hoặc email..."]','không có kết quả');await wait('document.body.innerText.includes("Không tìm thấy người dùng")');
  await fill('input[placeholder="Tìm theo tên hoặc email..."]','Tài khoản');await wait('document.querySelectorAll("tbody tr").length === 1');
  results.push({route:'/admin/users',search:'PASS name/email/no result'});
  assert.equal(exceptions.length,0,exceptions.join('\n'));
  await fs.writeFile(path.join(artifacts,'result.json'),JSON.stringify({status:'PASS',results},null,2));
  console.log('PASS 13 protected/admin route states, responsive and no console errors');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-state-audit-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}








