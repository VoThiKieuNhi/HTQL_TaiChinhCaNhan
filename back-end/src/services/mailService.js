import { ApiError } from '../utils/ApiError.js';

export async function createMailTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_FROM || (!SMTP_USER || !SMTP_PASS) && process.env.SMTP_ALLOW_NO_AUTH !== 'true') throw new ApiError(503, 'Dịch vụ email chưa được cấu hình. Vui lòng liên hệ quản trị viên.');
  let nodemailer;
  try { nodemailer = (await import('nodemailer')).default; }
  catch { throw new ApiError(503, 'Máy chủ chưa cài Nodemailer. Vui lòng liên hệ quản trị viên.'); }
  return nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: Number(SMTP_PORT) === 465, ...(SMTP_USER && SMTP_PASS ? { auth: { user: SMTP_USER, pass: SMTP_PASS } } : {}), requireTLS: process.env.SMTP_ALLOW_NO_AUTH !== 'true', connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
}
export async function verifyMailTransport(transport) {
  try { await transport.verify(); }
  catch { throw new ApiError(503, 'Không thể kết nối dịch vụ email. Vui lòng thử lại sau hoặc liên hệ quản trị viên.'); }
}

export async function sendAccountMail(to, subject, text, html) {
  try {
    const transport = await createMailTransport();
    const info = await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text, ...(html ? { html } : {}) });
    if (!info.accepted?.length || info.rejected?.length) throw new Error();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, 'Chưa gửi được email. Vui lòng thử lại sau hoặc liên hệ quản trị viên.');
  }
}
