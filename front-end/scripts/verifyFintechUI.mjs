// Browser UI regression using intercepted, test-only API fixtures; never changes MongoDB.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const artifacts=fileURLToPath(new URL('../test-artifacts/fintech-unified/',import.meta.url));
await fs.mkdir(artifacts,{recursive:true});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'finance-unified-ui-'));
const user={id:'visual-test',name:'Nguyễn Văn A',email:'visual@example.test',role:'user',isActive:true,provider:'local',createdAt:'2024-01-01',birthday:'1995-08-15'};
let role='user', theme='light';
const now=new Date(),year=now.getFullYear(),month=now.getMonth()+1;
const categories=[{id:'cat1',name:'Ăn uống',type:'expense',transactionCount:2},{id:'cat2',name:'Lương',type:'income',transactionCount:1}];
const txs=[{id:'tx1',type:'expense',amount:80000,note:'Bữa trưa · Mã: BANK-ABC123',date:now.toISOString(),category:categories[0]},{id:'tx2',type:'income',amount:12000000,note:'Nhận lương',date:now.toISOString(),category:categories[1]}];
const monthly=Array.from({length:12},(_,index)=>({year,month:index+1,monthLabel:`${index+1}/${year}`,income:index+1===month?12000000:0,expense:index+1===month?80000:0,balance:index+1===month?11920000:0}));
const goal={_id:'goal1',name:'Tiết kiệm laptop',description:'Mục tiêu thử nghiệm',targetAmount:15000000,currentAmount:5000000,deadline:'2027-12-31T00:00:00.000Z',status:'active',priority:false,fundingHistory:[],createdAt:'2026-01-01T00:00:00.000Z'};
const settings={theme:'light',accent:'blue',currency:'VND',locale:'vi-VN',grouping:true,symbolPosition:'after',pageSize:10,notifications:{budgetWarning:true,budgetExceeded:true,goalCompleted:true,reminder:true}};
const calls=[],errors=[];
let bankLinks=[],bankEvents=[];
let notifications=[{_id:'notice1',message:'Cảnh báo thử nghiệm',href:'/budgets',createdAt:new Date().toISOString(),readAt:null},{_id:'notice2',message:'Mục tiêu thử nghiệm',href:'/goals',createdAt:new Date().toISOString(),readAt:null}];
function response(request){
 const route=new URL(request.url).pathname.split('/api')[1]; calls.push({method:request.method,route});
 const body=request.postData?JSON.parse(request.postData):{};
 if(route==='/auth/refresh'||route==='/auth/login')return {success:true,data:{user:{...user,role},token:'fixture-token'}};
 if(route==='/auth/profile')return {success:true,data:{user:{...user,role,...(request.method==='PUT'?body:{})}}};
 if(route==='/auth/logout')return {success:true,data:null};
 if(route==='/settings')return {success:true,data:{settings:{...settings,theme}}};
 if(route==='/notifications')return {success:true,data:{notifications,unreadCount:notifications.filter(n=>!n.readAt).length,total:notifications.length}};
 if(route==='/notifications/read-all'){notifications=notifications.map(n=>({...n,readAt:new Date().toISOString()}));return {success:true,data:null};}
 if(route.startsWith('/notifications/')){const id=route.split('/').at(-1);if(request.method==='DELETE')notifications=notifications.filter(n=>n._id!==id);else notifications=notifications.map(n=>n._id===id?{...n,readAt:new Date().toISOString()}:n);return {success:true,data:null};}
 if(route==='/dashboard')return {success:true,data:{dashboard:{totalIncome:12000000,totalExpense:80000,balance:11920000,transactionCount:2}}};
 if(route==='/statistics/monthly')return {success:true,data:{monthly}};
 if(route==='/statistics/categories')return {success:true,data:{categories:[{category:'Ăn uống',categoryId:'cat1',amount:80000,count:1}]}};
 if(route==='/transactions')return {success:true,data:{transactions:txs}};
 if(route==='/categories')return {success:true,data:{categories}};
 if(route==='/bank-connections'){
  if(request.method==='POST'){const connection={id:'bank1',bank:body.bank,accountName:body.accountName,accountNumberMasked:'••••7890',environment:'test',active:true,lastSyncAt:null};bankLinks=[connection];bankEvents=[{_id:'event1',type:'expense',amount:50000,date:now.toISOString(),status:'pending',note:'Test event',reference:'TEST'}];return {success:true,data:{connection,secret:'fixture-secret',webhookPath:'/test-only'}};}
  return {success:true,data:{connections:bankLinks}};
 }
 if(route==='/bank-connections/bank1/events')return {success:true,data:{events:bankEvents}};
 if(route==='/bank-connections/bank1/events/event1'){bankEvents=bankEvents.map(e=>({...e,status:body.action}));return {success:true,data:{event:bankEvents[0]}};}
 if(route==='/bank-connections/bank1'&&request.method==='DELETE'){bankLinks=bankLinks.map(c=>({...c,active:false}));return {success:true};}
 if(route==='/budgets')return {success:true,data:[{_id:'budget1',categoryId:'cat1',categoryName:'Ăn uống',amountLimit:3000000,totalSpent:80000,remaining:2920000,month,year}]};
 if(route==='/goals')return {success:true,data:{goals:[goal]}};
 if(route==='/admin/dashboard')return {success:true,data:{dashboard:{totalUsers:5,activeUsers:4,inactiveUsers:1,totalTransactions:12}}};
 if(route==='/admin/users')return {success:true,data:{users:[{...user,id:'u1'},{id:'u2',name:'Kiểm thử',email:'test@example.test',role:'user',isActive:false,createdAt:'2026-01-01'}]}};
 throw new Error(`Unexpected API fixture request ${request.method} ${route}`);
}
const server=http.createServer(async(req,res)=>{try{let file=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!path.extname(file))file=path.join(root,'index.html');const ext=path.extname(file);res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'})[ext]||'text/html');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));let ws;
try{
 let port;for(let i=0;i<60;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await delay(250);}}assert.ok(port,'Edge not started');
 const targets=await(await fetch(`http://127.0.0.1:${port}/json`)).json();ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let next=0;const pending=new Map();const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++next,timer=setTimeout(()=>reject(Error(`CDP timeout ${method}`)),15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 ws.addEventListener('message',async event=>{const message=JSON.parse(event.data);if(message.id){const item=pending.get(message.id);if(item){clearTimeout(item.timer);pending.delete(message.id);message.error?item.reject(Error(message.error.message)):item.resolve(message.result);}return;}
  if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description||message.params.exceptionDetails.text);
  if(message.method==='Runtime.consoleAPICalled'&&message.params.type==='error')errors.push(message.params.args.map(v=>v.value||v.description).join(' '));
  if(message.method==='Fetch.requestPaused'){const {request,requestId}=message.params;try{const body=request.method==='OPTIONS'?'':JSON.stringify(response(request));await send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/json'},{name:'Access-Control-Allow-Origin',value:origin},{name:'Access-Control-Allow-Credentials',value:'true'},{name:'Access-Control-Allow-Headers',value:'content-type,authorization,accept'},{name:'Access-Control-Allow-Methods',value:'GET,POST,PUT,PATCH,DELETE,OPTIONS'}],body:Buffer.from(body).toString('base64')});}catch(error){errors.push(error.message);await send('Fetch.failRequest',{requestId,errorReason:'Failed'});}}
 });
 await send('Runtime.enable');await send('Page.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*/api/*'}]});
 const evaluate=async expression=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const wait=async(expression,label)=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await delay(100);}throw Error(`Timeout ${label||expression}; ${JSON.stringify(errors)}; ${JSON.stringify(calls.slice(-5))}; ${await evaluate('document.body.innerText.slice(0,800)')}`);};
 const shot=async name=>{const result=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(artifacts,name+'.png'),Buffer.from(result.data,'base64'));};
 const routes=['/dashboard','/transactions','/income','/expenses','/categories','/budgets','/reports','/goals','/history','/bank-connections','/profile','/settings','/admin/dashboard','/admin/users'];
 for(const mode of ['light','dark']){
  theme=mode;
  for(const route of routes){role=route.startsWith('/admin')?'admin':'user';await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:origin+route});await wait(`location.pathname === ${JSON.stringify(route)} && Boolean(document.querySelector(${JSON.stringify(route.startsWith('/admin')?'.admin-shell':'.dashboard-main')}))`,route);await delay(350);
   for(const width of [1440,1024,768,390]){await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await delay(90);const metrics=await evaluate('({width:document.documentElement.scrollWidth,inner:innerWidth})');assert.ok(metrics.width<=metrics.inner,`${mode} ${route} ${width}: ${JSON.stringify(metrics)}`);}
   if(['/dashboard','/transactions','/categories','/budgets','/profile','/settings','/admin/dashboard','/admin/users'].includes(route)){await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await delay(100);await shot(`${mode}-${route.slice(1).replaceAll('/','-')}`);}
   if (route === '/bank-connections') { await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Thêm liên kết")).click()'); await wait('Boolean(document.querySelector(".bank-form"))'); await shot(`bank-${mode}`); }
   if (route === '/transactions' && mode === 'dark') { await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Quét hóa đơn")).click()'); await wait('Boolean(document.querySelector(".receipt-modal"))'); await shot('receipt-dark'); await evaluate('document.querySelector(".receipt-close").click()'); }
   console.log(`PASS ${mode} ${route} at 1440/1024/768/390`);
  }
 }
 role='user';theme='light';
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:origin+'/dashboard'});await wait('Boolean(document.querySelector(".notification-count"))');
 assert.equal(await evaluate('document.querySelector(".notification-count").textContent'),'2');
 await evaluate('document.querySelector(".notification-button").click()');
 await wait('Boolean(document.querySelector(".notification-dropdown[open] .notification-list"))');
 assert.ok(await evaluate('(() => { const e=document.querySelector(".notification-list"), r=e.getBoundingClientRect(), hit=document.elementFromPoint(r.left+10,r.top+10); return r.left >= 0 && r.right <= innerWidth && (hit===e || e.contains(hit)); })()'),'notification popover visible and within viewport');
 await evaluate('document.querySelector(".notification-list article button").click()');
 await wait('document.querySelector(".notification-count")?.textContent === "1"');
 await evaluate('document.querySelector(".notification-list > button").click()');
 await wait('!document.querySelector(".notification-count")');
 console.log('PASS notification badge, popover, read one and read all (API fixtures)');
 await send('Page.navigate',{url:origin+'/transactions'});
 await wait('Array.from(document.querySelectorAll("button")).some(b=>b.textContent.includes("Quét hóa đơn"))');
 await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Quét hóa đơn")).click()');
 await wait('Boolean(document.querySelector("[role=dialog] input[type=file]"))');
 assert.ok(await evaluate('Boolean(document.querySelector("[role=dialog] .receipt-dropzone"))'));
 await shot('receipt-mobile');
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});await delay(150);await shot('receipt-desktop');
 await evaluate('(()=>{const input=document.querySelector(".receipt-file-input");const dt=new DataTransfer();dt.items.add(new File(["invalid"],"receipt.txt",{type:"text/plain"}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await wait('Boolean(document.querySelector(".receipt-error button"))');
 await evaluate('document.querySelector(".receipt-error button").click()');
 await wait('Boolean(document.querySelector(".receipt-review-column"))');
 await evaluate('document.querySelector(".receipt-type.expense").click()');
 await evaluate('(()=>{const e=document.querySelector(".receipt-money input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,"80000");e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 const dateParts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const datePart = type => dateParts.find(part => part.type === type).value;
 const receiptDate = `${datePart('year')}-${datePart('month')}-${datePart('day')}`;
 await evaluate(`(()=>{const e=document.querySelector('.receipt-field input[type=date]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(receiptDate)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate('(()=>{const e=document.querySelector(".receipt-field select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(e,"cat1");e.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await shot('receipt-review');
 await evaluate('document.querySelector("#receipt-review-form").requestSubmit()');
 await wait('Boolean(document.querySelector(".receipt-duplicate"))');
 assert.equal(calls.filter(call => call.method === 'POST' && call.route === '/transactions').length, 0);
 await evaluate('document.querySelector("#receipt-review-form").requestSubmit()');
 await wait('!document.querySelector("[role=dialog]")');
 assert.equal(calls.filter(call => call.method === 'POST' && call.route === '/transactions').length, 1);
 console.log('PASS receipt scanner, manual entry, duplicate warning and explicit confirmation (API fixtures)');
 await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Quét hóa đơn")).click()');
 await wait('Boolean(document.querySelector(".receipt-file-input"))');
 await evaluate('(()=>{const input=document.querySelector(".receipt-file-input");const dt=new DataTransfer();dt.items.add(new File(["invalid"],"receipt.txt",{type:"text/plain"}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await wait('Boolean(document.querySelector(".receipt-error button"))');
 await evaluate('document.querySelector(".receipt-error button").click()');
 await evaluate('document.querySelector(".receipt-type.expense").click()');
 await evaluate('(()=>{const e=document.querySelector(".receipt-money input");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,"90000");e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await evaluate('(()=>{const e=document.querySelector(".receipt-field input[type=date]");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,"2020-01-01");e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await evaluate('(()=>{const e=document.querySelector(".receipt-field select");Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set.call(e,"cat1");e.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await evaluate('(()=>{const e=Array.from(document.querySelectorAll("input")).find(e=>e.placeholder.includes("tham chiếu"));Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,"bank-abc123");e.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await evaluate('document.querySelector("#receipt-review-form").requestSubmit()');
 await wait('document.querySelector(".receipt-duplicate")?.textContent.includes("Mã giao dịch ngân hàng")');
 assert.equal(calls.filter(call => call.method === 'POST' && call.route === '/transactions').length, 1);
 await evaluate('document.querySelector(".receipt-close").click()');
 console.log('PASS duplicate bank reference across differing dates and amounts, before save');
 if (process.env.RECEIPT_OCR === '1') {
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Quét hóa đơn")).click()');
  const receiptImage = await evaluate(`(()=>{const source=document.createElement('canvas');source.width=1000;source.height=500;const ctx=source.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1000,500);ctx.fillStyle='black';ctx.font='48px Arial';ctx.fillText('RECEIPT',50,80);ctx.fillText('PAYMENT 250,000 VND',50,170);ctx.fillText('DATE 24/12/2026 10:30',50,260);const rotated=document.createElement('canvas');rotated.width=500;rotated.height=1000;const output=rotated.getContext('2d');output.translate(0,1000);output.rotate(-Math.PI/2);output.drawImage(source,0,0);return rotated.toDataURL('image/png');})()`);
  const receiptPath = path.join(artifacts,'receipt-rotated.png');
  await fs.writeFile(receiptPath,Buffer.from(receiptImage.split(',')[1],'base64'));
  const rootNode = await send('DOM.getDocument');
  const input = await send('DOM.querySelector',{nodeId:rootNode.root.nodeId,selector:'.receipt-file-input'});
  await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[receiptPath]});
  await wait('Boolean(document.querySelector(".receipt-preview img"))');
  await evaluate('document.querySelector(".receipt-preview-top button:nth-child(2)").click()');
  await evaluate('Array.from(document.querySelectorAll(".receipt-footer button")).find(b=>b.textContent.includes("Nhận diện ảnh")).click()');
  for(let i=0;i<900;i++){if(await evaluate('Boolean(document.querySelector(".receipt-review-column, .receipt-error"))'))break;await delay(100);}
  assert.ok(await evaluate('Boolean(document.querySelector(".receipt-review-column"))'),'Tesseract browser scan did not succeed');
  assert.equal(await evaluate('document.querySelector(".receipt-money input").value'),'250.000');
  await shot('receipt-ocr-success');
  await evaluate('document.querySelector(".receipt-close").click()');
  console.log('PASS actual Tesseract browser OCR on a generated receipt image');
 }
 await send('Page.navigate',{url:origin+'/bank-connections'});await wait('Boolean(document.querySelector(".bank-page"))');
 await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Thêm liên kết")).click()');
 await evaluate('(()=>{const values=["VCB","Tài khoản thử","1234567890"];document.querySelectorAll(".bank-form input").forEach((e,i)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(e,values[i]);e.dispatchEvent(new Event("input",{bubbles:true}));});})()');
 await evaluate('document.querySelector(".bank-form").requestSubmit()');await wait('Boolean(document.querySelector(".bank-secret"))');
 await wait('Boolean(document.querySelector(".bank-event"))');
 await evaluate('Array.from(document.querySelectorAll(".bank-event button")).find(b=>b.textContent.includes("Chuyển nội bộ")).click()');
 await wait('document.querySelector(".bank-event")?.textContent.includes("Chuyển khoản nội bộ")');
 await evaluate('window.confirm=()=>true; Array.from(document.querySelectorAll(".bank-card button")).find(b=>b.textContent.includes("Ngắt")).click()');
 await wait('document.querySelector(".bank-card")?.textContent.includes("Đã ngắt")');
 console.log('PASS bank setup, internal-transfer review and disconnect UI (intercepted API fixtures)');
 // Authentication screens should be public; make refresh fail without creating a session.
 await send('Fetch.disable');
 assert.deepEqual(errors,[],errors.join('\n'));
 await fs.writeFile(path.join(artifacts,'results.json'),JSON.stringify({status:'PASS',mode:'Intercepted API fixtures; no database writes',routes,viewports:[1440,1024,768,390],themes:['light','dark'],calls: calls.length},null,2));
 await send('Browser.close');
}finally{ws?.close();browser.kill();await new Promise(resolve=>server.close(resolve));if(path.dirname(path.resolve(profile))===path.resolve(os.tmpdir())&&path.basename(profile).startsWith('finance-unified-ui-'))await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:250}).catch(()=>{});}
