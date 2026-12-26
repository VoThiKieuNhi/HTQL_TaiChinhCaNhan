// Live local check: uses ADMIN_PASSWORD without printing it and revokes the session.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from '../../back-end/node_modules/dotenv/lib/main.js';
dotenv.config({path:fileURLToPath(new URL('../../back-end/.env', import.meta.url))});
assert.ok(process.env.ADMIN_PASSWORD, 'ADMIN_PASSWORD is not configured');
assert.ok(process.env.ADMIN_EMAIL, 'ADMIN_EMAIL is not configured');
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'finance-admin-live-'));
const browser=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${dir}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms)); let ws;
try {
 let port;for(let i=0;i<60;i++){try{port=(await fs.readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await delay(250);}} assert.ok(port,'Edge did not start');
 const targets=await(await fetch(`http://127.0.0.1:${port}/json`)).json();ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 let id=0;const pending=new Map();const send=(method,params={})=>new Promise((resolve,reject)=>{const seq=++id;pending.set(seq,{resolve,reject});ws.send(JSON.stringify({id:seq,method,params}));});
 ws.addEventListener('message',e=>{const x=JSON.parse(e.data);if(!x.id)return;const p=pending.get(x.id);if(!p)return;pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result);});
 await send('Runtime.enable');await send('Page.enable');
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error('Browser evaluation failed');return r.result.value;};
 const wait=async expr=>{for(let i=0;i<150;i++){if(await evaluate(expr))return;await delay(100);}throw Error('Timeout waiting for browser state');};
 await send('Page.navigate',{url:'http://localhost:5173/admin/login'});await wait('Boolean(document.querySelector("input[name=email]"))');
 for (const [name,value] of [['email',process.env.ADMIN_EMAIL],['password',process.env.ADMIN_PASSWORD]]) await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify('input[name='+name+']')}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await evaluate('document.querySelector(".admin-login-form").requestSubmit()');await wait('location.pathname === "/admin/dashboard" && Boolean(document.querySelector(".admin-shell"))');
 console.log('PASS live browser Admin login and dashboard');
 await send('Page.reload');await wait('location.pathname === "/admin/dashboard" && Boolean(document.querySelector(".admin-shell"))');console.log('PASS live browser refresh session');
 await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Đăng xuất")).click()');await wait('location.pathname === "/admin/login"');console.log('PASS live browser logout');
 await send('Browser.close');
} finally {ws?.close();browser.kill();if(path.dirname(path.resolve(dir))===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('finance-admin-live-'))await fs.rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250}).catch(()=>{});}
