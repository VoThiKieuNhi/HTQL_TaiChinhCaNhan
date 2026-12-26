import crypto from 'node:crypto';
import { ApiError } from '../utils/ApiError.js';
export function testSecret(id) {
  const master = process.env.SEPAY_TEST_MASTER_SECRET || '';
  if (process.env.SEPAY_TEST_ENABLED !== 'true' || Buffer.byteLength(master) < 32) throw new ApiError(503, 'SePay Test mode chưa được cấu hình.');
  return crypto.createHmac('sha256', master).update('sepay-test:' + id).digest('hex');
}
export function verifySepay(req, res, next) {
  try {
    if (!Buffer.isBuffer(req.body)) throw new ApiError(415, 'Webhook yêu cầu application/json.');
    const timestamp = req.get('X-SePay-Timestamp') || '';
    const signature = req.get('X-SePay-Signature') || '';
    if (!/^\d{10}$/.test(timestamp) || Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300 || !/^sha256=[a-f0-9]{64}$/i.test(signature)) throw new ApiError(401, 'Webhook không hợp lệ hoặc đã hết hạn.');
    const expected = crypto.createHmac('sha256', testSecret(req.params.id)).update(timestamp + '.').update(req.body).digest();
    const supplied = Buffer.from(signature.slice(7), 'hex');
    if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) throw new ApiError(401, 'Webhook không hợp lệ hoặc đã hết hạn.');
    try { req.sepayPayload = JSON.parse(req.body.toString('utf8')); } catch { throw new ApiError(400, 'JSON không hợp lệ.'); }
    next();
  } catch (error) { next(error); }
}
