// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/expenses/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-expense-ui-'));
const user = {id:'expense-ui',name:'Kiểm thử chi tiêu',email:'ui@example.test',role:'user',isActive:true};
const categories = [{id:'salary',name:'Ăn uống',type:'expense'},{id:'bonus',name:'Mua sắm',type:'expense'},{id:'other',name:'Đi lại',type:'expense'}];
const now = new Date(), month = now.getMonth()+1, year=now.getFullYear();
const period = year+'-'+String(month).padStart(2,'0');
const prev = new Date(year,month-2,1), prior=prev.getFullYear()+'-'+String(prev.getMonth()+1).padStart(2,'0');
let transactions = Array.from({length:12},(_,i)=>({id:'t'+i,type:'expense',category:categories[i%3],amount:100000*(i+1),note:'Khoản chi '+i,date:period+'-'+String(i+1).padStart(2,'0')+'T12:00:00+07:00'}));
transactions.push({id:'previous',type:'expense',category:categories[0],amount:3000000,note:'Tháng trước',date:prior+'-05T12:00:00+07:00'});
transactions.push({id:'income-only',type:'income',category:{id:'salary-other',name:'Lương',type:'income'},amount:99999999,note:'Không thuộc chi tiêu',date:period+'-01T12:00:00+07:00'});
const calls=[],exceptions=[];
let failNext=false;
function respond(request) {
 const url=new URL(request.url),route=url.pathname.slice(url.pathname.indexOf('/api')+4),body=request.postData?JSON.parse(request.postData):{};
 calls.push({method:request.method,route});
 if(route==='/auth/profile')return {success:true,data:{user}};
 if(route==='/categories')return {success:true,data:{categories}};
 if(route.startsWith('/transactions')) {
  if(failNext){failNext=false;return {success:false,message:'Lỗi kiểm thử tải dữ liệu'};}
  const id=route.split('/')[2];
  if(request.method==='POST')transactions.push({...body,id:'created',category:categories.find(c=>c.id===body.category)});
  if(request.method==='PUT')Object.assign(transactions.find(t=>t.id===id),body,{category:categories.find(c=>c.id===body.category)});
  if(request.method==='DELETE')transactions=transactions.filter(t=>t.id!==id);
  if(id && request.method==='GET')return {success:true,data:{transaction:transactions.find(t=>t.id===id)}};
  const rows=transactions.filter(t=>(!url.searchParams.get('type')||t.type===url.searchParams.get('type'))&&(!url.searchParams.get('category')||t.category.id===url.searchParams.get('category'))&&(!url.searchParams.get('month')||t.date.startsWith(url.searchParams.get('year')+'-'+url.searchParams.get('month').padStart(2,'0')))&&(!url.searchParams.get('startDate')||new Date(t.date)>=new Date(url.searchParams.get('startDate')))&&(!url.searchParams.get('endDate')||new Date(t.date)<=new Date(url.searchParams.get('endDate'))));
  return {success:true,data:{transactions:rows}};
 }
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
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".transaction-page")) && !document.querySelector(".tx-list-panel [role=status]")'); await delay(400); };
  const submit = () => evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });

  const field = async (label,value) => { const selector=await evaluate('Array.from(document.querySelectorAll("[role=dialog] label")).filter(el => el.textContent === '+JSON.stringify(label)+').map(el => "#"+CSS.escape(el.htmlFor))[0]'); await fill(selector,value); };
  await navigate('/expenses');
  await wait('document.querySelector(".expense-overview").textContent.includes("7.800.000")');
  assert.ok(await evaluate('document.querySelector(".expense-overview").textContent.includes("3.000.000")'));
  assert.equal(await evaluate('document.querySelectorAll(".tx-description").length'),10);
  await click('[aria-label="Trang sau"]'); await wait('document.querySelectorAll(".tx-description").length === 2');
  await fill('[aria-label="Tìm khoản chi"]','Khoản chi 11'); await wait('document.querySelectorAll(".tx-description").length === 1');
  await fill('[aria-label="Tìm khoản chi"]',''); await wait('document.querySelectorAll(".tx-description").length === 10'); await fill('[aria-label="Lọc danh mục"]','salary'); await wait('document.querySelectorAll(".tx-description").length === 4');
  await fill('[aria-label="Lọc danh mục"]',''); await click('.tx-toolbar .tx-primary');
  await wait('Boolean(document.querySelector("[role=dialog]"))');
  await field('Danh mục','salary'); await field('Số tiền (đ)','250000'); await field('Mô tả / ghi chú','Khoản chi mới'); await submit();
  await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("Khoản chi mới")');
  await wait('document.querySelector(".expense-overview").textContent.includes("8.050.000")');
  await click('[aria-label="Sửa Khoản chi mới"]'); await field('Số tiền (đ)','350000'); await field('Mô tả / ghi chú','Khoản chi đã sửa'); await submit();
  await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("Khoản chi đã sửa")');
  await evaluate('Array.from(document.querySelectorAll(".tx-description")).find(el=>el.textContent === "Khoản chi đã sửa").click()');
  await wait('document.querySelector("[role=dialog]")?.textContent.includes("350.000")'); await click('[aria-label="Đóng hộp thoại"]');
  await click('[aria-label="Xóa Khoản chi đã sửa"]'); await wait('!document.body.innerText.includes("Khoản chi đã sửa") && document.querySelector(".expense-overview").textContent.includes("7.800.000")');
  await fill('[aria-label="Tháng giao dịch"]','2020-01'); await wait('document.body.innerText.includes("Chưa có khoản chi trong kỳ này")');
  await fill('[aria-label="Tháng giao dịch"]',period); await wait('document.querySelectorAll(".tx-description").length === 10');
  await click('.expense-list-heading button'); await fill('[aria-label="Từ ngày"]',period+'-01'); await wait('new URLSearchParams(location.search).get("start") !== null && !document.querySelector(".tx-list-panel [role=status]")'); await delay(150); await fill('[aria-label="Đến ngày"]',period+'-03'); await wait('document.querySelectorAll(".tx-description").length === 3');
  failNext = true; await fill('[aria-label="Lọc danh mục"]','bonus'); await wait('Boolean(document.querySelector(".tx-list-panel .dashboard-error"))'); await click('.tx-list-panel .dashboard-error button'); await wait('document.querySelectorAll(".tx-description").length === 1');
  await navigate('/expenses');
  for(const width of [1536,1280,768,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(350);
   assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'Overflow '+width);
   assert.equal(await evaluate('getComputedStyle(document.querySelector(".dashboard-panel")).backgroundColor'),'rgb(255, 255, 255)');
   await shot('expense-'+width);
  }
  await click('.tx-toolbar .tx-primary'); await wait('Boolean(document.querySelector("[role=dialog]"))');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("[role=dialog]")).backgroundColor'),'rgb(255, 255, 255)');
  await click('[aria-label="Đóng hộp thoại"]');
  await navigate('/income'); assert.equal(await evaluate('Boolean(document.querySelector(".expense-page"))'),false);
  assert.equal(exceptions.length,0,exceptions.join('\n'));
  await fs.writeFile(path.join(artifacts,'result.json'),JSON.stringify({status:'PASS',mode:'API contract fixtures only; no MongoDB access',checks:['current and previous totals','CRUD/detail and summary refresh','search/category/month/date filters and pagination','empty state','4 responsive widths, light theme/modal','income page unchanged','no console errors'],requests:calls},null,2));
  console.log('PASS expenses CRUD, totals, filters, pagination, empty states, 4 viewport widths, light dialog; income unchanged; no console errors');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-expense-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}






