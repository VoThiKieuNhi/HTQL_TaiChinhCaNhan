import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import baseToast from 'react-hot-toast';
import Button from '../../components/Button';
import AuthInput from '../../components/auth/AuthInput';
import { IoWallet, IoMailOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/format';

const toastStyle = { background: '#fff', color: '#1e293b', border: '1px solid #e2e8f0', borderRadius: '14px', boxShadow: '0 8px 30px #1e293b12' };
const toast = { success: (message) => baseToast.success(message, { style: toastStyle }) };

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setError('');
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

 const handleSubmit = async (e) => {
  e.preventDefault();
  if (loading) return;
  setError('');
  setLoading(true);

  try {
    const user = await login({ ...form, email: form.email.trim().toLowerCase() });

    if (user.role !== 'admin') {
      logout();
      setError('Tài khoản này không có quyền quản trị');
      return;
    }

    sessionStorage.removeItem('pfm_allow_user_app');
    toast.success('Đăng nhập Admin thành công!');
    navigate('/admin/dashboard', { replace: true });
  } catch (error) {
    setError(getErrorMessage(error));
  } finally {
    setLoading(false);
  }
};
  return <section className="admin-login-card">
    <div className="admin-login-brand"><span><IoWallet /></span><strong>Tài Chính Cá Nhân</strong></div>
    <div className="admin-login-label"><IoShieldCheckmarkOutline /> Khu vực quản trị</div>
    <h1>Đăng nhập quản trị viên</h1>
    <p className="admin-login-description">Hệ thống quản lý chi tiêu tài chính cá nhân</p>
    <form onSubmit={handleSubmit} className="admin-login-form" aria-busy={loading}>
      <AuthInput label="Email" icon={IoMailOutline} name="email" type="email" placeholder="Nhập email quản trị" value={form.email} onChange={handleChange} required autoComplete="username" />
      <AuthInput label="Mật khẩu" name="password" type="password" placeholder="Nhập mật khẩu" value={form.password} onChange={handleChange} required autoComplete="current-password" />
      <Button type="submit" loading={loading}> {loading ? 'Đang đăng nhập...' : 'Đăng nhập'} </Button>
    </form>
    {error && <p className="admin-login-error" role="alert">{error}</p>}
    <p className="admin-login-footer"><IoShieldCheckmarkOutline /> Dành cho quản trị viên hệ thống</p>
  </section>;
}
