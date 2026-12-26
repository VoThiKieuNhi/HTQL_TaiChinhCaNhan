import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

export async function browserSmoke({ baseURL, email, password, expenseCategory, adminEmail, deleteEmail }) {
  const root = fileURLToPath(new URL('../../front-end/dist/', import.meta.url));
  const artifacts = fileURLToPath(new URL('../test-artifacts/system-audit/', import.meta.url));
  await fs.mkdir(artifacts, { recursive: true });
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'finance-browser-'));
  const server = http.createServer(async (req, res) => {
    try {
      let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
      if (!path.extname(file)) file = path.join(root, 'index.html');
      res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
      res.end(await fs.readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const edge = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = spawn(edge, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let ws;
  const exceptions = [], network = [];
  try {
    let port;
    for (let i = 0; i < 60; i++) {
      try { port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; }
      catch { await delay(250); }
    }
    assert.ok(port, 'Headless Edge did not start');
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) })).json();
    ws = new WebSocket(targets.find((target) => target.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
    let next = 0;
    const pending = new Map();
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
      pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.addEventListener('message', async (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const item = pending.get(message.id); pending.delete(message.id);
        if (item) { clearTimeout(item.timer); message.error ? item.reject(new Error(message.error.message)) : item.resolve(message.result); }
        return;
      }
      if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.text);
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') exceptions.push('Browser console.error');
      if (message.method === 'Page.javascriptDialogOpening') await send('Page.handleJavaScriptDialog', { accept: true });
      if (message.method === 'Fetch.requestPaused') {
        const { request, requestId } = message.params;
        try {
          const source = new URL(request.url);
          const apiPath = source.pathname.slice(source.pathname.indexOf('/api') + 4) + source.search;
          const headers = { 'Content-Type': 'application/json' };
          const auth = Object.entries(request.headers).find(([key]) => key.toLowerCase() === 'authorization');
          if (auth) headers.Authorization = auth[1];
          let status = 204, body = '';
          if (request.method !== 'OPTIONS') {
            const response = await fetch(baseURL + apiPath, { method: request.method, headers, ...(request.postData ? { body: request.postData } : {}), signal: AbortSignal.timeout(10000) });
            status = response.status; body = await response.text();
            network.push({ method: request.method, path: apiPath, status });
          }
          await send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: '*' }], body: Buffer.from(body).toString('base64') });
        } catch (failure) { exceptions.push(`API proxy: ${failure.message}`); await send('Fetch.failRequest', { requestId, errorReason: 'Failed' }); }
      }
    });
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.bringToFront');
    await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
    await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: artifacts });
    const evaluate = async (expression) => {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    const wait = async (expression, label = expression) => {
      for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); }
      throw new Error(`Browser condition failed: ${label}`);
    };
    const click = async (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    const fillNow = async (selector, value) => evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)}); const proto = input.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, ${JSON.stringify(String(value))}); input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); })()`);
    const fill = async (selector,value) => { await fillNow(selector,value); await delay(150); };
    const field = async (label, value) => {
      const selector = await evaluate(`(() => { const label = Array.from(document.querySelectorAll('[role="dialog"] label')).find(l => l.textContent.trim().startsWith(${JSON.stringify(label)})); return '#' + CSS.escape(label.htmlFor); })()`);
      await fill(selector, value);
    };
    const navigate = async (route) => { await click(`.finance-nav-link[href="${route}"]`); await wait(`location.pathname === ${JSON.stringify(route)}`); await delay(700); };
    const screenshot = async (name) => { const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); await fs.writeFile(path.join(artifacts, `${name}.png`), Buffer.from(result.data, 'base64')); };

    await send('Page.navigate', { url: origin + '/login' });
    await wait('Boolean(document.querySelector("input[name=email]"))');
    await fill('input[name=email]', email); await fill('input[name=password]', password);
    await evaluate('document.querySelector("form").requestSubmit()');
    await wait('location.pathname === "/dashboard" && Boolean(document.querySelector(".finance-dashboard"))');
    assert.ok(await evaluate('document.body.innerText.includes("4.900.000")'), 'Dashboard totals after real login');
    console.log('BROWSER PASS real login and dashboard data');

    for (const route of ['/income', '/expenses', '/categories', '/budgets', '/reports', '/goals', '/history', '/profile', '/settings']) {
      await navigate(route);
      assert.equal(await evaluate('Boolean(document.querySelector("[role=alert]"))'), false, route);
    }

    for(const route of ['/dashboard','/transactions','/income','/expenses','/categories','/budgets','/reports','/history','/goals','/profile','/settings']){
      await navigate(route);
      assert.ok(await evaluate('Boolean(document.querySelector(".finance-nav-link[aria-current=page]"))'),'Active sidebar '+route);
      for(const width of [1536,768,390]){
        await send('Emulation.setDeviceMetricsOverride',{width,height:1024,deviceScaleFactor:1,mobile:false});await delay(120);
        assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'),'Overflow '+route+' '+width);
      }
      await send('Emulation.setDeviceMetricsOverride',{width:1536,height:1024,deviceScaleFactor:1,mobile:false});
    }
    await navigate('/categories');
    await evaluate('Array.from(document.querySelectorAll("button")).find(el => el.textContent.trim() === "Thêm danh mục").click()');
    await field('Tên danh mục', 'Danh mục giao diện'); await field('Loại', 'expense');
    await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
    await wait('!document.querySelector("[role=dialog]") && Array.from(document.querySelectorAll("h3")).some(el => el.textContent.includes("Danh mục giao diện"))');
    await click('[aria-label="Sửa Danh mục giao diện"]');
    await field('Tên danh mục', 'Danh mục đã sửa'); await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
    await wait('!document.querySelector("[role=dialog]") && Array.from(document.querySelectorAll("h3")).some(el => el.textContent.includes("Danh mục đã sửa"))');
    await click('[aria-label="Xóa Danh mục đã sửa"]');
    await wait('!Array.from(document.querySelectorAll("h3")).some(el => el.textContent.includes("Danh mục đã sửa"))');
    console.log('BROWSER PASS category Create/Read/Update/Delete');


    await navigate('/budgets');
    for(const limit of ['250000','90000']){
      await click('.manage-toolbar button');await wait('Boolean(document.querySelector("#budget-limit"))');
      await fill('#budget-category',expenseCategory.id);await fill('#budget-limit',limit);await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');await wait('!document.querySelector("[role=dialog]")');await delay(500);
    }
    await wait('document.body.innerText.includes("Vượt")');
    await navigate('/profile');await fill('#profile-name','Kiểm thử trình duyệt');await evaluate('document.querySelector(".manage-profile-form").requestSubmit()');await delay(600);
    await navigate('/transactions');
    await click('.tx-toolbar .tx-primary'); await wait('Boolean(document.querySelector("[role=dialog]"))');
    await field('Loại giao dịch', 'expense'); await field('Danh mục', expenseCategory.id);
    await field('Số tiền (đ)', '12345'); await field('Mô tả / ghi chú', 'Trình duyệt tạo');
    await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
    await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("Trình duyệt tạo")');
    await evaluate('Array.from(document.querySelectorAll(".tx-description")).find(el => el.textContent === "Trình duyệt tạo").click()');
    await wait('document.querySelector("[role=dialog]")?.innerText.includes("12.345")');
    await click('[aria-label="Đóng hộp thoại"]');
    await click('[aria-label="Sửa Trình duyệt tạo"]');
    await field('Số tiền (đ)', '23456'); await field('Mô tả / ghi chú', 'Trình duyệt sửa');
    await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');
    await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("Trình duyệt sửa")');
    await navigate('/dashboard'); await wait('document.body.innerText.includes("123.456")');
    await navigate('/transactions'); await click('[aria-label="Xóa Trình duyệt sửa"]');
    await wait('!document.body.innerText.includes("Trình duyệt sửa")');
    console.log('BROWSER PASS transaction Create/Read/Update/Delete and dashboard refresh');


    await navigate('/goals');await click('.goals-toolbar .tx-primary');await wait('Boolean(document.querySelector("[role=dialog]"))');
    await field('Tên mục tiêu','Mục tiêu trình duyệt');await field('Số tiền mục tiêu (đ)','10000000');await field('Số tiền đã tiết kiệm (đ)','0');await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');await wait('!document.querySelector("[role=dialog]") && document.body.innerText.includes("Mục tiêu trình duyệt")');
    for(const amount of ['500000','1000000']){
      await click('[aria-label="Thêm tiền Mục tiêu trình duyệt"]');await wait('Boolean(document.querySelector("[role=dialog]"))');await field('Số tiền thêm (đ)',amount);await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');await wait('!document.querySelector("[role=dialog]")');await delay(400);
    }
    await click('[aria-label="Chi tiết Mục tiêu trình duyệt"]');await wait('document.querySelectorAll(".goal-funding-timeline li").length === 2');await click('.goal-undo');await wait('document.querySelectorAll(".goal-funding-timeline li").length === 1');await click('[aria-label="Đóng hộp thoại"]');
    await click('[aria-label="Sửa Mục tiêu trình duyệt"]');await wait('Boolean(document.querySelector("[role=dialog]"))');await field('Mô tả mục tiêu','Đã sửa qua UI');await evaluate('document.querySelector("[role=dialog] form").requestSubmit()');await wait('!document.querySelector("[role=dialog]")');await delay(400);
    await click('[aria-label="Xóa Mục tiêu trình duyệt"]');await wait('!document.body.innerText.includes("Mục tiêu trình duyệt")');
    console.log('BROWSER PASS goals CRUD, funds/history/undo with real API');
    // Extra owned fixtures exercise client pagination and sorting; outer suite removes them.
    const token = await evaluate('localStorage.getItem("pfm_token")');
    for (let i = 0; i < 12; i++) {
      const response = await fetch(baseURL + '/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ type: 'expense', category: expenseCategory.id, amount: 1000 + i, date: new Date().toISOString(), note: `Phân trang ${i}` }) });
      assert.equal(response.status, 201);
    }
    await navigate('/transactions'); await wait('document.querySelectorAll(".tx-description").length === 10');
    await click('[aria-label="Trang sau"]'); await wait('document.querySelectorAll(".tx-description").length === 4');
    await fill('[aria-label="Tìm mô tả, ghi chú"]', 'Phân trang 11');
    await wait('document.querySelectorAll(".tx-description").length === 1');
    await click('[aria-label="Xuất Excel"]');
    await delay(700);
    assert.ok((await fs.readdir(artifacts)).some((file) => file.endsWith('.xlsx')), 'Excel download');
    await fill('[aria-label="Tìm mô tả, ghi chú"]', '');
    await fill('[aria-label="Loại giao dịch"]', 'income'); await wait('document.querySelectorAll(".tx-description").length === 1');
    await fill('[aria-label="Loại giao dịch"]', ''); await wait('document.querySelectorAll(".tx-description").length === 10');
    await fill('[aria-label="Lọc danh mục"]', expenseCategory.id); await wait('document.querySelector(".tx-list-panel h2").textContent.includes("13 giao dịch")');
    await fill('[aria-label="Lọc danh mục"]', '');
    console.log('BROWSER PASS search, type/category filters, pagination and Excel download');

    await delay(4500);
    for (const width of [1536, 1280, 768, 390]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 1024, deviceScaleFactor: 1, mobile: false });
      await delay(500);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `Horizontal overflow ${width}`);
      await screenshot(`transactions-${width}`);
    }
    await click('.mobile-menu'); assert.ok(await evaluate('document.querySelector(".finance-sidebar").classList.contains("is-open")')); await click('.finance-backdrop');
    await send('Emulation.setDeviceMetricsOverride', { width: 1536, height: 1024, deviceScaleFactor: 1, mobile: false });
    await navigate('/history'); assert.ok(await evaluate('Boolean(document.querySelector(".tx-date-group"))'));
    await navigate('/dashboard'); await screenshot('dashboard-functional');
    await send('Page.navigate',{url:origin+'/admin/users'});await wait('location.pathname === "/dashboard"');
    await click('.finance-sidebar button.finance-nav-link');await wait('location.pathname === "/login"');
    assert.equal(await evaluate('localStorage.getItem("pfm_token")'),null);
    await send('Page.navigate',{url:origin+'/goals'});await wait('location.pathname === "/login"');
    // Verify existing admin UI with a test-only admin; delete only the named fixture.
    await evaluate('localStorage.removeItem("pfm_token"); localStorage.removeItem("pfm_user")');
    await send('Page.navigate', { url: origin + '/admin/login' });
    await wait('Boolean(document.querySelector("input[name=email]"))');
    await fill('input[name=email]', adminEmail); await fill('input[name=password]', password);
    await evaluate('document.querySelector("form").requestSubmit()');
    await wait('location.pathname === "/admin/dashboard"');
    await click('a[href="/admin/users"]');
    await wait(`Array.from(document.querySelectorAll('tbody tr')).some(row => row.textContent.includes(${JSON.stringify(deleteEmail)}))`);
    await evaluate(`Array.from(document.querySelectorAll('tbody tr')).find(row => row.textContent.includes(${JSON.stringify(deleteEmail)})).querySelector('button[title="Xóa"]').click()`);
    await wait(`!Array.from(document.querySelectorAll('tbody tr')).some(row => row.textContent.includes(${JSON.stringify(deleteEmail)}))`);
    console.log('BROWSER PASS admin login, dashboard, users list and deletion of test-only user');
    assert.equal(exceptions.length, 0, exceptions.join('; '));
    assert.equal(network.filter((request) => request.status >= 400).length, 0, JSON.stringify(network.filter((request) => request.status >= 400)));
    await fs.writeFile(path.join(artifacts, 'browser-network.json'), JSON.stringify(network, null, 2));
    console.log(`BROWSER PASS responsive, history grouping; ${network.length} real API requests; no HTTP errors or runtime exceptions`);
    await send('Browser.close');
  } catch (error) {
    throw error;
  } finally {
    if (ws) ws.close(); browser.kill(); await new Promise((resolve) => server.close(resolve));
    // This directory is created exclusively above; never touch a user's browser profile.
    if (path.dirname(path.resolve(profile)) === path.resolve(os.tmpdir()) && path.basename(profile).startsWith('finance-browser-')) {
      await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
    }
  }
}


