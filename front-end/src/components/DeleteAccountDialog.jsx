import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import { useAuth } from '../hooks/useAuth';
import { loadGoogleIdentity } from '../utils/googleIdentity';
import api from '../api/axios';
import { getErrorMessage } from '../utils/format';

export default function DeleteAccountDialog({ onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const google = user.provider === 'google';
  const target = useRef(null);
  const [credential, setCredential] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!google) return;
    let active = true;
    loadGoogleIdentity().then(gis => {
      if (!active || !target.current) return;
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      if (!clientId) throw new Error('Chưa cấu hình Google. Vui lòng liên hệ quản trị viên.');
      gis.initialize({ client_id: clientId, auto_select: false, callback: response => { if (active) setCredential(response.credential); } });
      gis.renderButton(target.current, { theme: 'outline', size: 'large', text: 'signin_with', width: 260 });
    }).catch(error => { if (active) setError(getErrorMessage(error)); });
    return () => { active = false; };
  }, [google]);
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      await api.delete('/users/me', { data: { confirmation, ...(google ? { credential } : { currentPassword: password }) } });
      logout(); navigate('/login', { replace: true });
    } catch (error) { setError(getErrorMessage(error)); setBusy(false); }
  };
  return <Modal isOpen onClose={() => { if (!busy) onClose(); }} title="Xóa tài khoản vĩnh viễn"><form onSubmit={submit} className="settings-password"><p>Toàn bộ giao dịch, danh mục cá nhân, ngân sách, mục tiêu, cài đặt và thông báo sẽ bị xóa. Thao tác này không thể hoàn tác.</p>
    {google ? <><p>Xác thực lại đúng tài khoản Google của bạn trước khi xóa.</p><div ref={target} />{credential && <p role="status">Đã nhận xác thực Google. Bạn có thể xác nhận xóa.</p>}</> : <Input label="Mật khẩu hiện tại" type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />}
    <Input label="Nhập XÓA để xác nhận" required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
    {error && <p role="alert" className="expense-amount">{error}</p>}
    <button type="button" className="tx-secondary" disabled={busy} onClick={onClose}>Hủy</button><Button type="submit" variant="danger" loading={busy} disabled={confirmation !== 'XÓA' || (google && !credential)}>Xóa tài khoản vĩnh viễn</Button>
  </form></Modal>;
}
