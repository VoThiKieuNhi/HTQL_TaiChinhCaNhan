import mongoose from 'mongoose';
import BankConnection from '../models/BankConnection.js';
import BankEvent from '../models/BankEvent.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { lockAccount } from './accountService.js';
import { evaluateNotifications } from './notificationService.js';
import { testSecret } from '../middleware/sepayWebhook.js';

const safeConnection = c => ({ id:c.id, bank:c.bank, accountName:c.accountName, accountNumberMasked:'••••' + c.accountNumber.slice(-4), environment:c.environment, active:c.active, lastSyncAt:c.lastSyncAt, createdAt:c.createdAt });
export async function list(user) { return (await BankConnection.find({user}).select('+accountNumber').sort({createdAt:-1})).map(safeConnection); }
export async function create(user, body) {
  testSecret('configuration-check');
  await BankConnection.createIndexes();
  const connection = await BankConnection.create({user, bank:body.bank, accountName:body.accountName, accountNumber:body.accountNumber});
  return { connection:safeConnection(connection), webhookPath:'/api/bank-webhooks/sepay/test/' + connection.id, secret:testSecret(connection.id) };
}
export async function disconnect(user, id) {
  const connection = await BankConnection.findOneAndUpdate({_id:id,user,active:true}, {$set:{active:false}}, {new:true});
  if (!connection) throw new ApiError(404, 'Không tìm thấy liên kết đang hoạt động.');
}
export async function events(user, id) {
  if (!await BankConnection.exists({_id:id,user})) throw new ApiError(404, 'Không tìm thấy liên kết.');
  return BankEvent.find({user,connection:id}).sort({createdAt:-1, _id:-1}).limit(200).lean();
}
function parsePayload(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) throw new ApiError(400, 'Dữ liệu webhook không hợp lệ.');
  const id = typeof p.id === 'number' && Number.isSafeInteger(p.id) ? String(p.id) : typeof p.id === 'string' ? p.id : '';
  const dateText = typeof p.transactionDate === 'string' ? p.transactionDate : '';
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(dateText);
  const date = match ? new Date(dateText.replace(' ', 'T') + '+07:00') : new Date(NaN);
  const canonical = match && Number.isFinite(date.getTime()) && new Date(date.getTime()+7*3600000).toISOString().slice(0,19).replace('T',' ') === dateText;
  if (!/^[1-9]\d{0,29}$/.test(id) || !canonical || !['in','out'].includes(p.transferType) || !Number.isSafeInteger(p.transferAmount) || p.transferAmount <= 0 || typeof p.accountNumber !== 'string' || !/^[0-9]{4,50}$/.test(p.accountNumber) || typeof p.gateway !== 'string' || !p.gateway.trim() || p.gateway.length > 100 || (p.content != null && (typeof p.content !== 'string' || p.content.length > 500)) || (p.referenceCode != null && (typeof p.referenceCode !== 'string' || p.referenceCode.length > 100))) throw new ApiError(400, 'Dữ liệu giao dịch webhook không hợp lệ.');
  return {id, date, type:p.transferType === 'in' ? 'income':'expense', amount:p.transferAmount, note:p.content || '', reference:p.referenceCode || '', accountNumber:p.accountNumber, gateway:p.gateway.trim()};
}
export async function receiveWebhook(id, payload) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Không tìm thấy liên kết.');
  const data = parsePayload(payload);
  const initial = await BankConnection.findById(id).select('+accountNumber');
  if (!initial) throw new ApiError(404, 'Không tìm thấy liên kết.');
  const release = await lockAccount(initial.user);
  try {
    const connection = await BankConnection.findOne({_id:id,active:true,environment:'test'}).select('+accountNumber');
    if (!connection || !await User.exists({_id:connection.user,isActive:true,deletionRequestedAt:null})) throw new ApiError(404, 'Liên kết đã ngắt hoặc tài khoản không hoạt động.');
    if (connection.accountNumber !== data.accountNumber || connection.bank.toLocaleLowerCase('en-US') !== data.gateway.toLocaleLowerCase('en-US')) throw new ApiError(403, 'Tài khoản webhook không khớp liên kết.');
    await BankEvent.createIndexes();
    const filter = {user:connection.user, provider:'sepay', environment:'test', providerEventId:data.id};
    let result;
    try { result = await BankEvent.updateOne(filter, {$setOnInsert:{...filter,connection:connection._id,type:data.type,amount:data.amount,date:data.date,note:data.note,reference:data.reference}}, {upsert:true}); }
    catch (error) { if (error.code !== 11000) throw error; }
    const existing = await BankEvent.findOne(filter);
    if (!existing || String(existing.connection) !== String(connection._id) || existing.amount !== data.amount || existing.type !== data.type) throw new ApiError(409, 'Mã sự kiện đã tồn tại với dữ liệu khác.');
    await BankConnection.updateOne({_id:id,active:true}, {$set:{lastSyncAt:new Date()}});
    return !result?.upsertedCount;
  } finally { release(); }
}
export async function review(user, id, eventId, action, category) {
  const connection = await BankConnection.findOne({_id:id,user});
  if (!connection) throw new ApiError(404, 'Không tìm thấy liên kết.');
  if (!connection.active && action === 'import') throw new ApiError(409, 'Liên kết đã ngắt; không thể ghi giao dịch vào sổ.');
  let event = await BankEvent.findOne({_id:eventId,connection:id,user});
  if (!event) throw new ApiError(404, 'Không tìm thấy giao dịch.');
  if (event.status === 'imported' && action === 'import') return event;
  if (event.status !== 'pending' && event.status !== 'processing') throw new ApiError(409, 'Giao dịch đã được xử lý.');
  if (action === 'import') {
    const otherAccounts = await BankConnection.find({user, _id:{$ne:id}, environment:'test'}).select('+accountNumber');
    if (otherAccounts.some(account => event.note.includes(account.accountNumber))) throw new ApiError(409, 'Nội dung chứa số tài khoản thử nghiệm khác của bạn. Hãy kiểm tra chuyển khoản nội bộ.');
    if (!await Category.exists({_id:category,user,type:event.type})) throw new ApiError(400, 'Danh mục không phù hợp hoặc không thuộc tài khoản.');
  }
  if (event.status === 'pending') {
    event = await BankEvent.findOneAndUpdate({_id:eventId,user,status:'pending'}, {$set:{status:'processing',reviewAction:action,reviewCategory:category || null}}, {new:true});
    if (!event) throw new ApiError(409, 'Giao dịch đang được xử lý.');
  } else if (event.reviewAction !== action || String(event.reviewCategory || '') !== String(category || '')) throw new ApiError(409, 'Giao dịch đang được xử lý với lựa chọn khác.');
  if (action === 'import') {
    const note = [event.note, event.reference && ('Mã: ' + event.reference)].filter(Boolean).join(' · ').slice(0,500);
    try { await Transaction.create({_id:event._id, user, amount:event.amount, type:event.type, category, date:event.date, note, bankEvent:event._id}); }
    catch (error) {
      if (error.code !== 11000 || !await Transaction.exists({_id:event._id,user,bankEvent:event._id})) throw error;
    }
    event.status='imported'; event.transaction=event._id;
  } else event.status=action;
  await event.save();
  if (action === 'import') { try { await evaluateNotifications(user); } catch { /* reconciliation retries on next notification read */ } }
  return event;
}
