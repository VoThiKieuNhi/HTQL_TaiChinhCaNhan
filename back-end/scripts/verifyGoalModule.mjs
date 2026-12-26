import assert from 'node:assert/strict';
import { validationResult } from 'express-validator';
import Goal from '../src/models/FinancialGoal.js';
import { addFunds, undoLastFund } from '../src/services/goalService.js';
import { addFundsValidator } from '../src/validators/goalValidator.js';
const id='507f1f77bcf86cd799439011';
let stored={_id:id,user:'owner',currentAmount:3000,targetAmount:1000000,fundingHistory:[]};
Goal.findOne=async query=>query.user===stored.user?structuredClone(stored):null;
Goal.findOneAndUpdate=async (query,update)=>{
  if(query.user!==stored.user || query.currentAmount!==stored.currentAmount || query.targetAmount!==stored.targetAmount)return null;
  if(query.$expr && String(stored.fundingHistory.at(-1)?._id)!==String(query.$expr.$eq[1]))return null;
  stored.currentAmount+=update.$inc.currentAmount;
  if(update.$push)stored.fundingHistory.push({...update.$push.fundingHistory,_id:String(stored.fundingHistory.length+1).padStart(24,'0')});
  if(update.$pop)stored.fundingHistory.pop();
  stored.status=update.$set.status;
  return structuredClone(stored);
};
await assert.rejects(addFunds('other',id,{amount:1,date:'2026-10-02'}),error=>error.statusCode===404);
for(const amount of [0,-1,Infinity])await assert.rejects(addFunds('owner',id,{amount,date:'2026-10-02'}));
await addFunds('owner',id,{amount:500000,date:'2026-10-02T12:00:00+07:00',note:'First'});
assert.equal(stored.currentAmount,503000);assert.equal(stored.targetAmount-stored.currentAmount,497000);assert.equal(stored.status,'active');
await addFunds('owner',id,{amount:1000000,date:'2026-10-15T12:00:00+07:00',note:'Second'});
assert.equal(stored.currentAmount,1503000);assert.equal(stored.status,'completed');assert.equal(stored.fundingHistory.length,2);assert.equal(stored.fundingHistory[1].note,'Second');assert.equal(stored.fundingHistory[1].date.toISOString(),'2026-10-15T05:00:00.000Z');
await Promise.all([addFunds('owner',id,{amount:100,date:'2026-10-02'}),addFunds('owner',id,{amount:200,date:'2026-10-02'})]);
assert.equal(stored.currentAmount,1503300);assert.equal(stored.fundingHistory.length,4);
for(const body of [{amount:0,date:'2026-10-02'},{amount:1,date:'2026-02-30'},{amount:-1,date:'2026-10-02'}]){
 const req={params:{id},body};for(const rule of addFundsValidator)await rule.run(req);assert.equal(validationResult(req).isEmpty(),false);
}
const doc=new Goal({user:id,name:'Test',targetAmount:100,currentAmount:101,fundingHistory:[{amount:1,date:new Date(),note:'Saved'}]});await doc.validate();assert.equal(doc.status,'completed');assert.equal(doc.fundingHistory.length,1);

const latest=stored.fundingHistory.at(-1)._id;
await assert.rejects(undoLastFund('other',id,latest),e=>e.statusCode===404);
await undoLastFund('owner',id,latest);assert.equal(stored.currentAmount,1503100);
await assert.rejects(undoLastFund('owner',id,latest),e=>e.statusCode===409);
stored.currentAmount=0;await assert.rejects(undoLastFund('owner',id,stored.fundingHistory.at(-1)._id),e=>e.statusCode===409);
stored={_id:id,user:'owner',currentAmount:0,targetAmount:10000000,fundingHistory:[]};
await assert.rejects(undoLastFund('owner',id,latest),e=>e.statusCode===400);
await addFunds('owner',id,{amount:500000,date:'2026-10-02',note:'One'});
await addFunds('owner',id,{amount:1000000,date:'2026-10-15',note:'Two'});
assert.equal(stored.currentAmount,1500000);assert.equal(stored.fundingHistory.length,2);
await undoLastFund('owner',id,stored.fundingHistory.at(-1)._id);
assert.equal(stored.currentAmount,500000);assert.equal(stored.fundingHistory.length,1);
await addFunds('owner',id,{amount:9500000,date:'2026-10-16'});assert.equal(stored.currentAmount,10000000);assert.equal(stored.status,'completed');
console.log('PASS ownership, validators, schema, contributions, concurrent adds, undo, stale undo, nonnegative balance, full requested lifecycle. No MongoDB writes.');
