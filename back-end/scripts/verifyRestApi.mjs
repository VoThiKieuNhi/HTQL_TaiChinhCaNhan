import AccountSettings from '../src/models/AccountSettings.js';
import Notification from '../src/models/Notification.js';
import AuthSession from '../src/models/AuthSession.js';
import EmailChallenge from '../src/models/EmailChallenge.js';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import spec, {operations} from '../src/docs/openapi.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Transaction from '../src/models/Transaction.js';
import Budget from '../src/models/Budget.js';
import FinancialGoal from '../src/models/FinancialGoal.js';
import {currentPeriod} from '../src/utils/dateRange.js';
import {fileURLToPath} from 'node:url';

dotenv.config({path:fileURLToPath(new URL('../.env',import.meta.url))});
const owned = [], checks = [], requests = [];
let server, failure;
const run = crypto.randomBytes(10).toString('hex');
const password = crypto.randomBytes(20).toString('hex');
const createdViaApiEmails = [`rest-${run}-registered@example.test`, `rest-${run}-admin-created@example.test`];
const record = (name) => {checks.push(name);console.log('PASS '+name);};
try {
 await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000,autoIndex:false,autoCreate:false});
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const origin=`http://127.0.0.1:${server.address().port}`;
 async function call(method,path,token,body,status=200){
  const r=await fetch(origin+'/api'+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  const json=await r.json();requests.push({method,path:path.split('?')[0],status:r.status});
  assert.equal(r.status,status,`${method} ${path}: expected ${status}, got ${r.status}`);
  assert.equal(json.success,status<400);
  return json.data;
 }
 const health=await fetch(origin+'/api/health');assert.equal(health.status,200);
 const html=await (await fetch(origin+'/api-docs/')).text();assert.ok(html.includes('swagger-ui'));
 const init=await (await fetch(origin+'/api-docs/swagger-ui-init.js')).text();assert.ok(init.includes('bearerAuth'));
 const actualSpec=await (await fetch(origin+'/api-docs/openapi.json')).json();assert.deepEqual(actualSpec,spec);
 const postman=JSON.parse(await fs.readFile(new URL('../../docs/postman/ViCuaToi_REST_API.postman_collection.json',import.meta.url),'utf8'));
 assert.equal(postman.item.flatMap(g=>g.item).length,operations.length);
 // Match every actual router operation with the specification (no invented endpoints).
 const routes=[];
 for(const [file,prefix] of Object.entries({auth:'/auth',category:'/categories',transaction:'/transactions',budget:'/budgets',goal:'/goals',statistics:'/statistics',dashboard:'/dashboard',admin:'/admin',settings:'/settings',notification:'/notifications',user:'/users',bank:'/bank-connections',bankWebhook:'/bank-webhooks/sepay/test'})){
  const router=(await import(`../src/routes/${file}Routes.js`)).default;
  for(const layer of router.stack){if(layer.route)for(const method of Object.keys(layer.route.methods))routes.push(method+' '+(prefix+(layer.route.path==='/'?'':layer.route.path)).replace(':id','{id}').replace(':eventId','{eventId}'));}
 }
 routes.push('get /health');assert.deepEqual(routes.sort(),operations.map(o=>o.method+' '+o.path).sort());
 const options=await fetch(origin+'/api/transactions',{method:'OPTIONS',headers:{Origin:'http://localhost:5173','Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});assert.equal(options.status,204);assert.equal(options.headers.get('access-control-allow-origin'),'http://localhost:5173');
 record('Health, Swagger HTML/assets/JSON, route parity, Postman structure, CORS');
 for(const path of ['/auth/profile','/categories','/transactions','/budgets','/goals','/statistics/monthly','/statistics/categories','/dashboard','/admin/users'])await call('GET',path,null,undefined,401);
 await call('POST','/auth/register',null,{},400);
 await call('POST','/auth/login',null,{},400);
 await call('POST','/auth/google',null,{credential:''},401);
 // Preallocated IDs make cleanup possible even when an assertion or request fails.
 const users=[];
 for(const role of ['user','user','admin']){
  const _id=new mongoose.Types.ObjectId();owned.push(_id);
  const u=await User.create({_id,name:'REST API demo test',email:`rest-${run}-${owned.length}@example.test`,password,role});
  const auth=await call('POST','/auth/login',null,{email:u.email,password});
  assert.equal(jwt.verify(auth.token,process.env.JWT_SECRET).userId,String(_id));
  assert.ok(!('password' in auth.user));users.push({...auth,id:String(_id)});
 }
 const [a,b,admin]=users;
 const registered=await call('POST','/auth/register',null,{name:'Đăng ký kiểm thử',email:createdViaApiEmails[0],password},201);
 owned.push(new mongoose.Types.ObjectId(registered.user.id));
 assert.equal(registered.user.role,'user');
 await call('POST','/auth/login',null,{email:createdViaApiEmails[0],password});
 const created=(await call('POST','/admin/users',admin.token,{name:'Admin tạo user demo',email:createdViaApiEmails[1],password},201)).user;
 owned.push(new mongoose.Types.ObjectId(created.id));
 await call('GET','/admin/users',a.token,undefined,403);
 await call('GET','/auth/profile','invalid-token',undefined,401);
 await call('GET','/auth/profile',jwt.sign({userId:a.id},process.env.JWT_SECRET,{expiresIn:-10}),undefined,401);
 await call('GET','/auth/profile',a.token);
 await call('PUT','/auth/profile',a.token,{name:'Demo đã cập nhật'});
 record('JWT real signing/profile, ordinary login, Admin authorization, Google invalid input');
 const cat=(await call('POST','/categories',a.token,{name:'Ăn uống demo '+run,type:'expense'},201)).category;
 const ownCategories=(await call('GET','/categories?type=expense',a.token)).categories;
 assert.equal(ownCategories.length,1);assert.equal(ownCategories[0].id,cat.id);
 assert.equal((await call('GET','/categories',b.token)).categories.length,0);
 await call('PUT','/categories/'+cat.id,b.token,{name:'Không được sửa'},404);
 await call('DELETE','/categories/'+cat.id,b.token,undefined,404);
 await call('PUT','/categories/'+cat.id,a.token,{name:'Ăn uống demo cập nhật'});
 const {month,year}=currentPeriod();const date=`${year}-${String(month).padStart(2,'0')}-15T05:00:00.000Z`;
 const tx=(await call('POST','/transactions',a.token,{amount:50000,type:'expense',category:cat.id,date,note:'Bữa trưa demo'},201)).transaction;
 assert.ok(await Transaction.exists({_id:tx.id,user:a.id}));
 for(const method of ['GET','PUT','DELETE'])await call(method,'/transactions/'+tx.id,b.token,method==='PUT'?{amount:1}:undefined,404);
 await call('POST','/transactions',b.token,{amount:1,type:'expense',category:cat.id,date},404);
 await call('PUT','/transactions/'+tx.id,a.token,{amount:60000});
 const one=await call('GET','/transactions/'+tx.id,a.token);assert.equal(one.transaction.amount,60000);
 const filtered=await call('GET',`/transactions?type=expense&month=${month}&year=${year}`,a.token);assert.equal(filtered.transactions.length,1);
 for(const path of ['/categories','/transactions','/goals'])await call('POST',path,a.token,{},400);
 for(const path of ['/transactions/bad-id','/goals/bad-id','/admin/users/bad-id'])await call('GET',path,path.startsWith('/admin')?admin.token:a.token,undefined,400);
 const missing=new mongoose.Types.ObjectId().toString();
 for(const path of ['/transactions/','/goals/','/admin/users/'])await call('GET',path+missing,path.startsWith('/admin')?admin.token:a.token,undefined,404);
 record('Category/transaction CRUD, validation, filters, invalid/nonexistent IDs and user isolation');
 const budget=await call('POST','/budgets',a.token,{categoryId:cat.id,amountLimit:100000,month,year});
 await call('POST','/budgets',a.token,{categoryId:cat.id,amountLimit:200000,month,year});
 assert.equal(await Budget.countDocuments({userId:a.id}),1);
 const budgets=await call('GET',`/budgets?month=${month}&year=${year}`,a.token);assert.equal(budgets[0].totalSpent,60000);
 assert.equal((await call('GET',`/budgets?month=${month}&year=${year}`,b.token)).length,0);
 await call('POST','/budgets',b.token,{categoryId:cat.id,amountLimit:1,month,year},400);
 assert.ok(budget._id);
 await call('PUT','/budgets/'+budget._id,b.token,{amountLimit:1},404);
 await call('DELETE','/budgets/'+budget._id,b.token,undefined,404);
 await call('PUT','/budgets/'+budget._id,a.token,{amountLimit:-1},400);
 const updatedBudget=await call('PUT','/budgets/'+budget._id,a.token,{amountLimit:220000});
 assert.equal(updatedBudget.amountLimit,220000);
 const goal=(await call('POST','/goals',a.token,{name:'Laptop demo',targetAmount:1000000},201)).goal;
 await call('GET','/goals/'+goal._id,b.token,undefined,404);
 await call('PUT','/goals/'+goal._id,b.token,{name:'Không được sửa'},404);
 await call('DELETE','/goals/'+goal._id,b.token,undefined,404);
 await call('PATCH',`/goals/${goal._id}/add-funds`,b.token,{amount:1,date},404);
 await call('PUT','/goals/'+goal._id,a.token,{priority:true});
 const funded=(await call('PATCH',`/goals/${goal._id}/add-funds`,a.token,{amount:500000,date,note:'Đóng góp demo'})).goal;
 assert.equal(funded.currentAmount,500000);assert.equal(funded.fundingHistory.length,1);
 await call('PATCH',`/goals/${goal._id}/undo-last-fund`,a.token,{fundingId:missing},409);
 const undone=(await call('PATCH',`/goals/${goal._id}/undo-last-fund`,a.token,{fundingId:funded.fundingHistory[0]._id})).goal;assert.equal(undone.currentAmount,0);assert.equal(undone.fundingHistory.length,0);
 const complete=(await call('PATCH',`/goals/${goal._id}/add-funds`,a.token,{amount:1000000,date})).goal;assert.equal(complete.status,'completed');
 await call('GET','/goals/'+goal._id,a.token);
 await call('GET','/goals',a.token);
 await call('DELETE','/goals/'+goal._id,a.token);assert.equal(await FinancialGoal.countDocuments({_id:goal._id}),0);
 record('Budget upsert/spent/isolation; goal CRUD/add-funds/history/undo/conflict/completion');
 const monthly=(await call('GET',`/statistics/monthly?year=${year}`,a.token)).monthly;assert.equal(monthly.length,12);assert.equal(monthly.find(m=>m.month===month).expense,60000);
 const categories=(await call('GET',`/statistics/categories?type=expense&year=${year}&month=${month}`,a.token)).categories;assert.equal(categories[0].amount,60000);
 assert.equal((await call('GET','/dashboard',a.token)).dashboard.totalExpense,60000);
 await call('GET','/statistics/monthly?year=invalid',a.token,undefined,400);
 await call('DELETE','/transactions/'+tx.id,a.token);assert.equal(await Transaction.countDocuments({_id:tx.id}),0);
 await call('DELETE','/categories/'+cat.id,a.token,undefined,400); // budget remains linked
 await call('DELETE','/budgets/'+budget._id,a.token);
 assert.equal(await Budget.countDocuments({_id:budget._id}),0);
 await call('DELETE','/budgets/'+budget._id,a.token,undefined,404);
 await call('DELETE','/categories/'+cat.id,a.token);
 const extra=(await call('POST','/categories',a.token,{name:'Danh mục có thể xóa '+run,type:'income'},201)).category;
 await call('DELETE','/categories/'+extra.id,a.token);assert.equal(await Category.countDocuments({_id:extra.id}),0);
 record('Statistics and Dashboard match MongoDB, safe deletes and linked-category guard');
 await call('GET','/admin/dashboard',admin.token);
 await call('GET','/admin/users',admin.token);
 await call('GET','/admin/users/'+b.id,admin.token);
 await call('PUT','/admin/users/'+b.id,admin.token,{name:'Demo quản trị cập nhật'});
 await call('PATCH','/admin/users/'+b.id+'/status',admin.token,{isActive:false});
 await call('GET','/auth/profile',b.token,undefined,403);
 await call('PATCH','/admin/users/'+b.id+'/status',admin.token,{isActive:true});
 await call('POST','/auth/login',null,{email:b.user.email,password});
 await call('DELETE','/admin/users/'+b.id,admin.token);assert.equal(await User.countDocuments({_id:b.id}),0);
 await call('DELETE','/admin/users/'+admin.id,admin.token,undefined,400);
 record('Admin read/update/lock/unlock/delete only dedicated fixture users; self-delete denied');
} catch(error){failure=error;console.error('FAIL '+error.message);process.exitCode=1;}
finally {
 if(mongoose.connection.readyState===1){
  // Recover only this run's two unpredictable reserved emails if an HTTP assertion failed after insert.
  const recovered=await User.find({email:{$in:createdViaApiEmails}}).select('_id');
  owned.push(...recovered.map(u=>u._id));
  await AuthSession.deleteMany({user:{$in:owned}});await EmailChallenge.deleteMany({user:{$in:owned}});await AccountSettings.deleteMany({user:{$in:owned}});await Notification.deleteMany({user:{$in:owned}});await Transaction.deleteMany({user:{$in:owned}});await Budget.deleteMany({userId:{$in:owned}});await FinancialGoal.deleteMany({user:{$in:owned}});await Category.deleteMany({user:{$in:owned}});await User.deleteMany({_id:{$in:owned}});
  const counts=await Promise.all([User.countDocuments({_id:{$in:owned}}),Transaction.countDocuments({user:{$in:owned}}),Budget.countDocuments({userId:{$in:owned}}),FinancialGoal.countDocuments({user:{$in:owned}}),Category.countDocuments({user:{$in:owned}})]);
  assert.ok(counts.every(c=>c===0));record('Cleanup verified by preallocated fixture owner IDs');
 }
 if(server)await new Promise(resolve=>server.close(resolve));await mongoose.disconnect();
 await fs.writeFile(new URL('../../docs/REST_API_TEST_RESULTS.json',import.meta.url),JSON.stringify({status:failure?'FAIL':'PASS',time:new Date().toISOString(),mode:'Real HTTP + MongoDB; temporary test users; no real account mutations',checks,requestCount:requests.length,requests,limitations:['Google successful login requires real GIS credential; invalid input tested here.','Postman collection structurally checked; desktop Postman execution not automated.']},null,2)+'\n');
}

