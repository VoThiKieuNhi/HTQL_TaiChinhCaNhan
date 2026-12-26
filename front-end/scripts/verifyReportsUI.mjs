// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/reports/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-reports-ui-'));
const user={id:'reports-ui',name:'Kiểm thử báo cáo',email:'ui@example.test',role:'user',isActive:true};
const year=new Date().getFullYear();
const calls=[],exceptions=[];
let failNext=false;
function months(y){return Array.from({length:12},(_,i)=>{const factor=y===2020?0:y===year?1:.5;const income=y===2021?0:(i+1)*2000000*factor,expense=y===2021?1000000:(i+1)*1000000*factor;return {year:y,month:i+1,monthLabel:y+'-'+String(i+1).padStart(2,'0'),income,expense,balance:income-expense};});}
function respond(request){
 const url=new URL(request.url),route=url.pathname.slice(url.pathname.indexOf('/api')+4),y=Number(url.searchParams.get('year')),m=Number(url.searchParams.get('month'));
 calls.push({method:request.method,route,query:Object.fromEntries(url.searchParams)});
 if(route==='/auth/profile')return {success:true,data:{user}};
 if(failNext){failNext=false;return {success:false,message:'Lỗi tải kiểm thử'};}
 if(route==='/statistics/monthly')return {success:true,data:{monthly:months(y)}};
 if(route==='/statistics/categories'){
  assert.equal(url.searchParams.get('type'),'expense');
  const expense=months(y).filter(row=>!m||row.month===m).reduce((sum,row)=>sum+row.expense,0);
  return {success:true,data:{categories:expense?[{categoryId:'food',category:'Ăn uống',amount:expense*.5,count:5},{categoryId:'shopping',category:'Mua sắm',amount:expense*.3,count:3},{categoryId:'travel',category:'Đi lại',amount:expense*.2,count:2}]:[]}};
 }
 throw new Error('Unexpected request '+route);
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
  const wait = async (expression) => { for (let i = 0; i < 250; i++) { if (await evaluate(expression)) return; await delay(100); } throw new Error(`Condition failed: ${expression}`); };
  const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const fillNow = (selector, value) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true})); })()`);
  const fill = async (selector,value) => {await fillNow(selector,value);await delay(150);};
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".reports-page")) && !document.querySelector(".reports-skeleton")'); await delay(400); };
  const submit = () => evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });

  await navigate('/reports'); await wait('document.querySelector(".reports-summary").textContent.includes("156.000.000")');
  assert.ok(await evaluate('document.querySelector(".reports-summary").textContent.includes("78.000.000")'));
  assert.ok(await evaluate('document.querySelector(".reports-summary").textContent.includes("50.0%")'));
  assert.equal(await evaluate('document.querySelectorAll(".reports-top-row").length'),3);
  await fill('[aria-label="Tháng báo cáo"]','1'); await wait('!document.querySelector(".reports-skeleton")');
  assert.ok(await evaluate('document.querySelector(".reports-summary").textContent.includes("2.000.000")'));
  assert.ok(await evaluate('document.querySelector(".reports-comparison").textContent.includes("tháng 12/")'));
  assert.ok(await evaluate('document.querySelector(".reports-comparison").textContent.includes("12.000.000")'));
  await fill('[aria-label="Năm báo cáo"]','2020'); await wait('document.body.innerText.includes("Chưa có thu chi trong kỳ đã chọn")');
  assert.ok(await evaluate('document.body.innerText.includes("Chưa đủ dữ liệu ở hai kỳ để so sánh")'));
  await fill('[aria-label="Năm báo cáo"]','2021'); await wait('!document.querySelector(".reports-skeleton")');
  assert.ok(await evaluate('document.querySelector(".reports-summary").textContent.includes("Chưa có thu nhập để tính tỷ lệ")'));
  await fill('[aria-label="Năm báo cáo"]','1900'); await wait('!document.querySelector(".reports-skeleton")'); assert.ok(calls.every(call=>call.query.year !== '1899'));
  failNext=true; await fill('[aria-label="Năm báo cáo"]',String(year)); await wait('Boolean(document.querySelector(".reports-page [role=alert]"))');
  await click('.reports-page .dashboard-error button'); await wait('!document.querySelector(".reports-skeleton") && !document.querySelector(".reports-page [role=alert]")');
  await click('.reports-filters button'); await wait('document.querySelector(".reports-filters select").value === String(new Date().getMonth()+1) && !document.querySelector(".reports-skeleton")');
  await fill('[aria-label="Tháng báo cáo"]',''); await wait('!document.querySelector(".reports-skeleton")');
  for(const width of [1536,1280,768,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(400);
   assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'Overflow '+width);
   assert.equal(await evaluate('getComputedStyle(document.querySelector(".reports-page .dashboard-panel")).backgroundColor'),'rgb(255, 255, 255)');
   await shot('reports-'+width);
  }
  assert.equal(exceptions.length,0,exceptions.join('\n'));
  assert.ok(calls.every(call=>call.method==='GET'));
  await fs.writeFile(path.join(artifacts,'browser-result.json'),JSON.stringify({status:'PASS',mode:'Browser contract fixtures; real data separately checked read-only',checks:['summary totals/savings ratio','expense-only category queries','month/year and January rollover comparison','zero income, empty state, error retry','4 widths and dark preference stays light','no console errors'],requests:calls},null,2));
  console.log('PASS reports totals, filters, comparison, expense-only categories, empty/error/zero-income, responsive; no console errors');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-reports-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}

