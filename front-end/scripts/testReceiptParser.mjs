import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReceipt, parseVietnameseMoney } from '../src/utils/receiptParser.js';

test('Vietnamese money formats', () => { assert.equal(parseVietnameseMoney('250.000đ'),250000); assert.equal(parseVietnameseMoney('250,000 VND'),250000); });
test('expense receipt and category', () => { const r=parseReceipt('Ăn uống\nTổng thanh toán: 250.000đ\n02/10/2026 10:30', [{id:'food',name:'Ăn uống',type:'expense'}]); assert.equal(r.amount,250000); assert.equal(r.type,'expense'); assert.equal(r.date,'2026-10-02'); assert.equal(r.time,'10:30'); assert.equal(r.category,'food'); });
test('bank income and reference, prefer transaction to balance', () => { const r=parseReceipt('Vietcombank\nNhận tiền\nSố tiền: 250,000 VND\nSố dư: 2.500.000 VND\nMã giao dịch: ABCDEF123'); assert.equal(r.amount,250000); assert.equal(r.type,'income'); assert.equal(r.bank,'Vietcombank'); assert.equal(r.reference,'ABCDEF123'); });
test('ambiguous type is never guessed', () => assert.equal(parseReceipt('Số tiền 250.000đ').type,''));
test('invalid date stays empty', () => assert.equal(parseReceipt('Ngày 31/02/2026').date,''));
test('single-digit hour is normalized for the time input', () => assert.equal(parseReceipt('Ngày 02/10/2026 9:30').time,'09:30'));
