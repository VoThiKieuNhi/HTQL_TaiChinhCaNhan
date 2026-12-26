import fs from 'node:fs/promises';
import spec, { operations } from '../src/docs/openapi.js';
const root = new URL('../../docs/', import.meta.url);
await fs.mkdir(new URL('postman/', root), {recursive:true});
const groups = new Map();
const variableFor = (path) => path.startsWith('/bank-') ? 'bankId' : path.startsWith('/budgets') ? 'budgetId' : path.startsWith('/notifications') ? 'notificationId' : path.startsWith('/admin/users') ? 'userId' : path.startsWith('/transactions') ? 'transactionId' : path.startsWith('/categories') ? 'categoryId' : 'goalId';
for (const item of operations) {
  const {method,path,tag,status,operation,capture} = item;
  const resourceVar = variableFor(path);
  const url = '{{baseUrl}}' + path.replace('{id}',`{{${resourceVar}}}`).replace('{eventId}','{{bankEventId}}');
  let body = item.example ? structuredClone(item.example) : undefined;
  if (path === '/auth/register' || (path === '/admin/users' && method === 'post')) body = {name:'Người dùng demo',email:'{{demoEmail}}',password:'{{demoPassword}}',...(tag==='Admin'?{role:'user',isActive:true}:{})};
  if (path === '/auth/login') body={email:'{{loginEmail}}',password:'{{loginPassword}}'};
  if (path === '/auth/google') body={credential:'{{googleCredential}}'};
  if (body?.category) body.category='{{categoryId}}';
  if (body?.fundingId) body.fundingId='{{fundingId}}';
  const isMutation = method !== 'get';
  const test = [`pm.test('HTTP ${status}', () => pm.response.to.have.status(${status}));`,"pm.test('JSON success', () => pm.expect(pm.response.json().success).to.eql(true));"];
  if(capture==='auth') test.push("if(pm.response.code >= 200 && pm.response.code < 300){const d=pm.response.json().data;pm.collectionVariables.set(d.user.role==='admin'?'adminToken':'token',d.token);}");
  if(['category','transaction','goal'].includes(capture)) test.push(`if(pm.response.code < 300){const d=pm.response.json().data.${capture};pm.collectionVariables.set('${capture}Id',d.id||d._id);}`);
  if(capture==='bank') test.push("if(pm.response.code < 300)pm.collectionVariables.set('bankId',pm.response.json().data.connection.id);");
  if(capture==='budget') test.push("if(pm.response.code < 300)pm.collectionVariables.set('budgetId',pm.response.json().data._id);");
  if(capture==='adminUser') test.push("if(pm.response.code < 300)pm.collectionVariables.set('userId',pm.response.json().data.user.id);");
  if(capture==='funding') test.push("if(pm.response.code < 300){const h=pm.response.json().data.goal.fundingHistory;pm.collectionVariables.set('fundingId',h[h.length-1]._id);}");
  const query=(operation.parameters||[]).filter(p=>p.in==='query').map(p=>({key:p.name,value:p.name==='year'?'2026':p.name==='month'?'11':p.name==='type'?'expense':p.name==='category'?'{{categoryId}}':'2026-11-01T00:00:00.000Z',disabled:true,description:p.description}));
  const request={method:method.toUpperCase(),auth:item.publicAccess?{type:'noauth'}:{type:'bearer',bearer:[{key:'token',value:tag==='Admin'?'{{adminToken}}':'{{token}}',type:'string'}]},header:[...(body?[{key:'Content-Type',value:'application/json'}]:[]),...(operation.parameters||[]).filter(p=>p.in==='header').map(p=>({key:p.name,value:'',description:'Cần chữ ký HMAC hợp lệ; không lưu khóa vào collection.'}))],url:{raw:url,host:['{{baseUrl}}'],path:path.replace('{id}',`{{${resourceVar}}}`).replace('{eventId}','{{bankEventId}}').split('/').filter(Boolean),...(query.length?{query}:{})},description:(isMutation?'TÁC ĐỘNG: request có thể tạo/cập nhật/xóa dữ liệu thật. Kiểm tra URL, tài khoản và ID demo trước khi Send.\n\n':'')+operation.description,...(body?{body:{mode:'raw',raw:JSON.stringify(body,null,2),options:{raw:{language:'json'}}}}:{})};
  if(!groups.has(tag))groups.set(tag,[]);
  groups.get(tag).push({name:item.summary,request,event:[{listen:'test',script:{type:'text/javascript',exec:test}}],response:[]});
}
const variables={baseUrl:'http://localhost:5000/api',token:'',adminToken:'',userId:'',categoryId:'',transactionId:'',budgetId:'',bankId:'',bankEventId:'',goalId:'',notificationId:'',fundingId:'',demoEmail:'',demoPassword:'',loginEmail:'',loginPassword:'',googleCredential:''};
const collection={info:{name:'Ví Của Tôi – REST API',description:'Các endpoint theo source. Chạy từng request, không chạy toàn bộ collection với dữ liệu thật. Điền biến tài khoản demo riêng. Không lưu hoặc export JWT/mật khẩu thật.',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},variable:Object.entries(variables).map(([key,value])=>({key,value,type:'string'})),item:[...groups].map(([name,item])=>({name,item}))};
await fs.writeFile(new URL('postman/ViCuaToi_REST_API.postman_collection.json',root),JSON.stringify(collection,null,2)+'\n');
await fs.writeFile(new URL('openapi.json',root),JSON.stringify(spec,null,2)+'\n');
const table=['# Danh mục REST API thực tế','',`Tổng: ${operations.length} operations. URL dưới đây đã gồm /api. Request/response chi tiết tại Swagger và docs/openapi.json.`, '', '| Method | URL | Chức năng | Quyền | Request | Response thành công | HTTP |','|---|---|---|---|---|---|---|'];
for(const item of operations){const response=item.operation.responses[item.status].content['application/json'].schema;const data=response.properties.data;const shape=data?.$ref?.split('/').at(-1)|| (data?.type==='array'?'data: array':data?.properties?'data: '+Object.keys(data.properties).join(', '):'success, message, timestamp');table.push(`| ${item.method.toUpperCase()} | /api${item.path} | ${item.summary} | ${item.path.startsWith('/bank-webhooks/')?'HMAC SePay Test':item.publicAccess?'Công khai':item.tag==='Admin'?'Admin':'JWT, dữ liệu của chính user'} | ${item.body||'—'}${(item.operation.parameters||[]).length?' + '+item.operation.parameters.map(p=>p.name).join(', '):''} | ${shape} | ${Object.keys(item.operation.responses).join(', ')} |`);}
await fs.writeFile(new URL('API_INVENTORY.md',root),table.join('\n')+'\n');
console.log(`Generated OpenAPI, Postman and inventory: ${operations.length} operations`);

