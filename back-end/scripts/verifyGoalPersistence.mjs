import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import * as goals from '../src/services/goalService.js';
import Goal from '../src/models/FinancialGoal.js';
// Real persistence, only a uniquely-owned temporary goal. No auth/user/config changes.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const owner = new mongoose.Types.ObjectId().toString();
const other = new mongoose.Types.ObjectId().toString();
let id;
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  let goal = await goals.createGoal(owner, { name: 'Temporary goals verification', targetAmount: 10000000, currentAmount: 0 });
  id = goal._id;
  await assert.rejects(goals.getGoal(other, id), error => error.statusCode === 404);
  await assert.rejects(goals.addFunds(other, id, { amount: 500000, date: '2026-10-02' }), error => error.statusCode === 404);
  goal = await goals.addFunds(owner, id, { amount: 500000, date: '2026-10-02T12:00:00+07:00', note: 'First contribution' });
  assert.equal(goal.currentAmount, 500000);
  goal = await goals.addFunds(owner, id, { amount: 1000000, date: '2026-10-15T12:00:00+07:00', note: 'Second contribution' });
  goal = await goals.getGoal(owner, id);
  assert.equal(goal.currentAmount, 1500000); assert.equal(goal.fundingHistory.length, 2);
  assert.equal(goal.fundingHistory[1].note, 'Second contribution');
  assert.equal(goal.fundingHistory[1].date.toISOString(), '2026-10-15T05:00:00.000Z');
  const undone = goal.fundingHistory.at(-1)._id;
  goal = await goals.undoLastFund(owner, id, undone);
  assert.equal(goal.currentAmount, 500000); assert.equal(goal.fundingHistory.length, 1);
  await assert.rejects(goals.undoLastFund(owner, id, undone), error => error.statusCode === 409);
  goal = await goals.addFunds(owner, id, { amount: 9500000, date: '2026-10-16' });
  assert.equal(goal.currentAmount, 10000000); assert.equal(goal.status, 'completed');
  assert.ok(goal.completedAt);
  goal = await goals.undoLastFund(owner, id, goal.fundingHistory.at(-1)._id);
  assert.equal(goal.currentAmount, 500000); assert.equal(goal.status, 'active'); assert.equal(goal.fundingHistory.length, 1);
  goal = await goals.updateGoal(owner, id, { priority: true, description: 'Updated' });
  assert.equal(goal.priority, true); assert.equal(goal.fundingHistory.length, 1);
  assert.equal((await goals.getGoals(owner)).length, 1);
  await goals.deleteGoal(owner, id);
  assert.equal(await Goal.countDocuments({ _id: id, user: owner }), 0);
  console.log('PASS real MongoDB goal CRUD, ownership, 500000 + 1000000, history, undo, completion, undo back to active, priority. Temporary goal deleted; existing account data untouched.');
} finally {
  if (id && mongoose.connection.readyState === 1) await Goal.deleteOne({ _id: id, user: owner });
  await mongoose.disconnect();
}
