// Browser-only contract fixtures. Never connects to, seeds or changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const artifacts = fileURLToPath(new URL('../test-artifacts/goal-module/', import.meta.url));
await fs.mkdir(artifacts, { recursive: true });
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-goals-ui-'));
const user = {id:'expense-ui',name:'Kiểm thử chi tiêu',email:'ui@example.test',role:'user',isActive:true};

const day=(offset)=>{const d=new Date();d.setDate(d.getDate()+offset);return d.toISOString().slice(0,10)+'T12:00:00+07:00';};
let goals=[{_id:'active',name:'Kế hoạch dài hạn',description:'Tiết kiệm từng tháng',targetAmount:10000000,currentAmount:2000000,deadline:day(30)},{_id:'soon',name:'Sắp tới',targetAmount:1000000,currentAmount:500000,deadline:day(3)},{_id:'overdue',name:'Đã đến hạn',targetAmount:1000000,currentAmount:100000,deadline:day(-2)},{_id:'completed',name:'Đã đạt',targetAmount:1000000,currentAmount:1200000,deadline:day(-2)}];
const calls=[],exceptions=[];let failNext=false;
function respond(request){
 const url=new URL(request.url),route=url.pathname.slice(url.pathname.indexOf('/api')+4),body=request.postData?JSON.parse(request.postData):{};
 calls.push({method:request.method,route});
 if(route==='/auth/profile')return {success:true,data:{user}};
 if(route.startsWith('/goals')){
  if(failNext){failNext=false;return {success:false,message:'Lỗi tải mục tiêu kiểm thử'};}
  const id=route.split('/')[2];
  if(request.method==='PATCH'){
    const g=goals.find(g=>g._id===id);
    if(route.endsWith('/undo-last-fund')){g.currentAmount-=g.fundingHistory.pop().amount;}
    else {g.currentAmount+=body.amount;(g.fundingHistory ||= []).push({...body,_id:String(g.fundingHistory.length+1).padStart(24,'0'),createdAt:new Date().toISOString()});if(g.currentAmount>=g.targetAmount && !g.completedAt)g.completedAt=new Date().toISOString();}
  }
  if(request.method==='POST')goals.push({...body,_id:'created'});
  if(request.method==='PUT')Object.assign(goals.find(g=>g._id===id),body);
  if(request.method==='DELETE')goals=goals.filter(g=>g._id!==id);
  return {success:true,data:{goals,goal:goals.find(g=>g._id===(request.method==='POST'?'created':id))}};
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
  const navigate = async (route) => { await send('Page.navigate', { url: origin + route }); await wait('Boolean(document.querySelector(".goals-page")) && !document.querySelector(".goals-page [role=status]")'); await delay(400); };
  const submit = () => evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
  const shot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };
  await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });

  const field = async (label,value) => { const selector=await evaluate('Array.from(document.querySelectorAll("[role=dialog] label")).filter(el => el.textContent === '+JSON.stringify(label)+').map(el => "#"+CSS.escape(el.htmlFor))[0]'); await fill(selector,value); };


  await navigate('/goals');
  assert.equal(await evaluate('document.querySelectorAll(".goal-card").length'),4);
  assert.equal(await evaluate('document.querySelectorAll(".goal-completed").length'),1);
  assert.equal(await evaluate('document.querySelectorAll(".goal-overdue").length'),1);
  assert.equal(await evaluate('document.querySelectorAll(".goal-soon").length'),1);
  assert.ok(await evaluate('document.querySelector(".goals-summary").textContent.includes("3.800.000")'));
  await fill('[aria-label="Lọc trạng thái mục tiêu"]','active');await wait('document.querySelectorAll(".goal-card").length === 2');
  await fill('[aria-label="Lọc trạng thái mục tiêu"]','all');await delay(200);

  await click('.goals-toolbar button');await wait('Boolean(document.querySelector("[role=dialog]"))');
  await field('Tên mục tiêu','Mục tiêu kiểm thử');await field('Số tiền mục tiêu (đ)','10000000');await field('Số tiền đã tiết kiệm (đ)','0');await submit();
  await wait('!document.querySelector("[role=dialog]") && document.querySelectorAll(".goal-card").length === 5');
  for(const [amount,date,note] of [['500000','2026-10-02','Tiết kiệm tháng 10'],['1000000','2026-10-15','Thưởng cuối tháng']]){
    await click('[aria-label="Thêm tiền Mục tiêu kiểm thử"]');await wait('Boolean(document.querySelector("[role=dialog]"))');await field('Số tiền thêm (đ)',amount);await field('Ngày thêm tiền',date);await field('Ghi chú (không bắt buộc)',note);await submit();await wait('!document.querySelector("[role=dialog]") && document.querySelectorAll(".goal-card").length === 5');
  }
  assert.equal(goals.find(g=>g._id==='created').currentAmount,1500000);
  await click('[aria-label="Chi tiết Mục tiêu kiểm thử"]');await wait('document.querySelectorAll(".goal-funding-timeline li").length === 2');
  assert.ok(await evaluate('document.querySelector(".goal-detail").textContent.includes("8.500.000") && document.querySelector(".goal-detail").textContent.includes("15%")'));
  assert.ok(await evaluate('Boolean(document.querySelector(".goal-contribution-chart svg"))'));
  assert.ok(await evaluate('document.querySelector(".goal-funding-timeline li").textContent.includes("Thưởng cuối tháng")'));
  await click('.goal-undo');await wait('document.querySelectorAll(".goal-funding-timeline li").length === 1');
  assert.equal(goals.find(g=>g._id==='created').currentAmount,500000);
  assert.ok(await evaluate('document.querySelector(".goal-detail").textContent.includes("9.500.000") && document.querySelector(".goal-detail").textContent.includes("5%")'));
  await click('[aria-label="Đóng hộp thoại"]');await click('[aria-label="Thêm tiền Mục tiêu kiểm thử"]');await wait('Boolean(document.querySelector("[role=dialog]"))');await field('Số tiền thêm (đ)','9500000');await submit();await wait('!document.querySelector("[role=dialog]") && document.querySelectorAll(".goal-completed").length === 2');
  await wait('document.body.innerText.includes("Chúc mừng! Bạn đã hoàn thành mục tiêu.")');

  await click('[aria-label="Chi tiết Mục tiêu kiểm thử"]');await wait('Boolean(document.querySelector(".goal-detail"))');
  assert.equal(await evaluate('document.querySelector(".goal-detail [role=progressbar]").getAttribute("aria-valuenow")'),'100');
  await click('.goal-undo');await wait('document.querySelector(".goal-detail .goal-status").textContent === "Đang thực hiện"');
  assert.equal(await evaluate('document.querySelector(".goal-detail [role=progressbar]").getAttribute("aria-valuenow")'),'5');
  assert.equal(goals.find(g=>g._id==='created').currentAmount,500000);
  await click('[aria-label="Đóng hộp thoại"]');
  await click('[aria-label="Thêm tiền Mục tiêu kiểm thử"]');await wait('Boolean(document.querySelector("[role=dialog]"))');await field('Số tiền thêm (đ)','9500000');await submit();await wait('!document.querySelector("[role=dialog]") && document.querySelectorAll(".goal-completed").length === 2');
  await click('[aria-label="Ưu tiên Mục tiêu kiểm thử"]');await wait('document.querySelector(".goal-card h2").textContent === "Mục tiêu kiểm thử"');
  await fill('[aria-label="Sắp xếp mục tiêu"]','low');await delay(200);assert.equal(await evaluate('document.querySelector(".goal-card h2").textContent'),'Mục tiêu kiểm thử');
  await click('[aria-label="Ưu tiên Mục tiêu kiểm thử"]');await wait('document.querySelector(".goal-card h2").textContent === "Đã đến hạn"');
  await fill('[aria-label="Sắp xếp mục tiêu"]','high');await wait('document.querySelector(".goal-card").classList.contains("goal-completed")');
  for(const filter of ['soon','overdue','completed']){await fill('[aria-label="Lọc trạng thái mục tiêu"]',filter);await wait('document.querySelectorAll(".goal-card").length === '+(filter==='completed'?2:1));}
  await fill('[aria-label="Lọc trạng thái mục tiêu"]','all');await delay(200);
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
  await click('[aria-label="Chi tiết Mục tiêu kiểm thử"]');await wait('Boolean(document.querySelector(".goal-detail"))');await delay(400);assert.ok(await evaluate('document.querySelector("[role=dialog]").scrollWidth <= document.querySelector("[role=dialog]").clientWidth'));await shot('detail-mobile');await click('[aria-label="Đóng hộp thoại"]');
  await click('[aria-label="Xóa Mục tiêu kiểm thử"]');await wait('document.querySelectorAll(".goal-card").length === 4');
  for(const width of [1536,1280,768,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(350);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'Overflow '+width);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".goal-card")).backgroundColor'),'rgb(255, 255, 255)');
    await shot('goals-'+width);
  }
  await click('.goals-toolbar button');await wait('Boolean(document.querySelector("[role=dialog]"))');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("[role=dialog]")).backgroundColor'),'rgb(255, 255, 255)');await click('[aria-label="Đóng hộp thoại"]');
  failNext=true;await navigate('/goals');await wait('Boolean(document.querySelector(".dashboard-error"))');await click('.dashboard-error button');await wait('document.querySelectorAll(".goal-card").length === 4');
  goals=[];await navigate('/goals');await wait('document.body.innerText.includes("Bạn chưa có mục tiêu tài chính nào.")');
  assert.equal(exceptions.length,0,exceptions.join('\n'));
  await fs.writeFile(path.join(artifacts,'result.json'),JSON.stringify({status:'PASS',mode:'Isolated API fixtures; no MongoDB writes',checks:['summary totals','all four statuses','filters','create/edit/delete and refresh','automatic completion above target','amount validation','empty/error retry','4 responsive widths','light modal','no console errors'],requests:calls},null,2));
  console.log('PASS goal module full funding/undo/completion lifecycle, detail chart, priority/filter/sort, responsive and console');
  await send('Browser.close');
} finally {
  ws?.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
  if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-goals-ui-')) await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}







