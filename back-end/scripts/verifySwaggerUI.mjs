// Read-only browser smoke: Swagger rendering and a real GET /api/health via Try it out.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'vi-cua-toi-swagger-'));
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let ws;
try{
 let port;
 for(let i=0;i<80;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await delay(200);}}
 assert.ok(port,'Edge unavailable');
 const targets=await(await fetch(`http://127.0.0.1:${port}/json`)).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 const pending=new Map(),errors=[];let id=0;
 const send=(method,params={})=>new Promise((resolve,reject)=>{const key=++id;const timer=setTimeout(()=>reject(new Error('CDP timeout '+method)),15000);pending.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));});
 ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);if(p){clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}}if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console.error');});
 await send('Page.enable');await send('Runtime.enable');
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
 const wait=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await delay(150);}throw new Error('UI condition failed: '+expression);};
 await send('Page.navigate',{url:'http://localhost:5000/api-docs/'});
 await wait('document.querySelectorAll(".opblock").length===48');
 assert.ok(await evaluate('Boolean(document.querySelector(".authorize"))'));
 await evaluate('Array.from(document.querySelectorAll(".opblock")).find(e=>e.textContent.includes("/health")).querySelector(".opblock-summary-control").click()');
 await wait('Boolean(document.querySelector(".try-out__btn"))');await evaluate('document.querySelector(".try-out__btn").click()');
 await evaluate('document.querySelector(".execute").click()');
 await wait('Boolean(document.querySelector(".live-responses-table"))');
 const response=await evaluate('document.querySelector(".live-responses-table").innerText');assert.ok(response.includes('200'));assert.ok(response.includes('Personal Finance Management API is running'));
 assert.equal(errors.length,0);
 console.log('PASS Swagger: 48 operations, Authorize, Try it out GET health 200, no JS console errors');
 await fs.writeFile(new URL('../../docs/SWAGGER_UI_TEST_RESULTS.json',import.meta.url),JSON.stringify({status:'PASS',checks:['48 operations rendered','Authorize visible','Try it out sends real GET /api/health and displays 200 JSON','No runtime/console errors'],url:'http://localhost:5000/api-docs/'},null,2)+'\n');
 await send('Browser.close');
}finally{
 ws?.close();browser.kill();
 const resolved=path.resolve(profile);
 if(path.dirname(resolved)===path.resolve(os.tmpdir())&&path.basename(resolved).startsWith('vi-cua-toi-swagger-'))await fs.rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:250}).catch(()=>{});
}


