import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthCard from '../components/auth/AuthCard';
import AuthInput from '../components/auth/AuthInput';
import api from '../api/axios';
import { getErrorMessage } from '../utils/format';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [challenge, setChallenge] = useState('');
  const [code, setCode] = useState('');
  const [grant, setGrant] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [nextSend, setNextSend] = useState(0);
  const [clock, setClock] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const remaining = Math.max(0, Math.ceil((nextSend - clock) / 1000));
  const perform = async fn => { if (busy) return; setBusy(true); setError(''); try { await fn(); } catch (failure) { setError(getErrorMessage(failure)); } finally { setBusy(false); } };
  const send = event => { event.preventDefault(); perform(async () => { const { data } = await api.post('/auth/password-resets', { email }); setChallenge(data.data.challengeId); setNextSend(Date.now() + 60000); setInfo(data.message); setCode(''); }); };
  const verify = event => { event.preventDefault(); perform(async () => { const { data } = await api.post('/auth/password-resets/verify', { challengeId: challenge, code }); setGrant(data.data.resetToken); setInfo('Mã xác minh hợp lệ. Hãy đặt mật khẩu mới trong 5 phút.'); }); };
  const reset = event => { event.preventDefault(); if (password !== confirm) { setError('Mật khẩu xác nhận không khớp.'); return; } perform(async () => { await api.post('/auth/password-resets/complete', { resetToken: grant, newPassword: password, confirmPassword: confirm }); setGrant(''); setPassword(''); setConfirm(''); setDone(true); setInfo('Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.'); }); };
  return <AuthCard title="Khôi phục mật khẩu" subtitle="Xác minh email để bảo vệ tài khoản của bạn.">
    {info && <p className="auth-reset-status" role="status">{info}</p>}{error && <p className="auth-form-error" role="alert">{error}</p>}
    {!done && !grant && <form className="auth-form" onSubmit={send}><AuthInput label="Email" type="email" required value={email} onChange={event => { setEmail(event.target.value); setChallenge(''); setCode(''); setNextSend(0); setInfo(''); }} autoComplete="email" /><button className="auth-submit" disabled={busy || remaining > 0}>{busy ? 'Đang gửi...' : challenge ? remaining ? `Gửi lại sau ${remaining} giây` : 'Gửi lại OTP' : 'Gửi OTP'}</button></form>}
    {!done && challenge && !grant && <form className="auth-form" onSubmit={verify}><AuthInput label="Mã OTP gồm 6 chữ số" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={event => setCode(event.target.value)} autoComplete="one-time-code" /><button className="auth-submit" disabled={busy}>Xác nhận OTP</button></form>}
    {!done && grant && <form className="auth-form" onSubmit={reset}><AuthInput label="Mật khẩu mới" type="password" required minLength={8} value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" /><AuthInput label="Xác nhận mật khẩu mới" type="password" required minLength={8} value={confirm} onChange={event => setConfirm(event.target.value)} autoComplete="new-password" /><button className="auth-submit" disabled={busy}>{busy ? 'Đang lưu...' : 'Đặt lại mật khẩu'}</button></form>}
    <p className="auth-switch"><Link to="/login">Quay về đăng nhập</Link></p>
  </AuthCard>;
}
