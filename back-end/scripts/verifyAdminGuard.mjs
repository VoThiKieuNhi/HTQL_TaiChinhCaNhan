import assert from 'node:assert/strict';
import User from '../src/models/User.js';
import { deleteUser } from '../src/services/adminService.js';
User.findById = async () => ({ _id: 'last-active', role: 'admin', isActive: true });
let checkedActive = false;
User.countDocuments = async query => { if (query.isActive === true) { checkedActive = true; return 0; } return 2; };
await assert.rejects(deleteUser('inactive-admin', 'last-active'), error => error.statusCode === 400);
assert.ok(checkedActive);
console.log('PASS cannot delete last active admin even when another inactive admin exists; no database access');
