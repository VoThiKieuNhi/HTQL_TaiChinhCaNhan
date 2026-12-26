import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuMail, LuArrowRight } from 'react-icons/lu';
import toast from 'react-hot-toast';
import AuthCard from '../components/auth/AuthCard';
import AuthInput from '../components/auth/AuthInput';
import SocialAuthButton from '../components/auth/SocialAuthButton';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/format';

export default function LoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const handleChange = (event) => { setForm((previous) => ({ ...previous, [event.target.name]: event.target.value })); setError(''); };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true); setError('');
    try {
      const user = await login({ ...form, rememberMe });
      if (user.role === 'admin') {
        await logout();
        const message = 'Tài khoản Admin chỉ được đăng nhập tại trang Admin';
        setError(message); toast.error(message); return;
      }
      sessionStorage.removeItem('pfm_allow_user_app');
      toast.success('Đăng nhập thành công!');
      navigate('/dashboard', { replace: true });
    } catch (failure) { const message = getErrorMessage(failure); setError(message); toast.error(message); }
    finally { setLoading(false); }
  };
  return <AuthCard title="Chào mừng trở lại!" subtitle="Đăng nhập để tiếp tục quản lý tài chính của bạn.">
    <form className="auth-form" onSubmit={handleSubmit} aria-busy={loading}>
      <AuthInput label="Email" icon={LuMail} name="email" type="email" placeholder="Nhập địa chỉ email" value={form.email} onChange={handleChange} required autoComplete="email" />
      <AuthInput label="Mật khẩu" name="password" type="password" placeholder="Nhập mật khẩu của bạn" value={form.password} onChange={handleChange} required autoComplete="current-password" />
      <div className="auth-form-options"><label><input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} />Ghi nhớ đăng nhập</label><Link to="/forgot-password">Quên mật khẩu?</Link></div>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}<LuArrowRight /></button>
    </form>
    <SocialAuthButton rememberMe={rememberMe} /><p className="auth-switch">Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></p>
  </AuthCard>;
}
