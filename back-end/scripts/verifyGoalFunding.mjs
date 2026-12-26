import assert from 'node:assert/strict';
import { validationResult } from 'express-validator';
import Goal from '../src/models/FinancialGoal.js';
import { addFunds } from '../src/services/goalService.js';
import { addFundsValidator } from '../src/validators/goalValidator.js';
const id='507f1f77bcf86cd799439011';
let stored={_id:id,user:'owner',currentAmount:3000,targetAmount:1000000,fundingHistory:[]};
Goal.findOne=async query=>query.user===stored.user?structuredClone(stored):null;
Goal.findOneAndUpdate=async (query,update)=>{
  if(query.user!==stored.user || query.currentAmount!==stored.currentAmount || query.targetAmount!==stored.targetAmount)return null;
  stored.currentAmount+=update.$inc.currentAmount;
  stored.fundingHistory.push(update.$push.fundingHistory);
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
console.log('PASS funding service: ownership, validation, 500000 + 1000000, remaining/status/history, concurrent contributions; schema validation. In-memory persistence stub, no MongoDB writes.');
