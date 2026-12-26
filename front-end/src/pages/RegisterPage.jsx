import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuMail, LuUserRound, LuArrowRight } from 'react-icons/lu';
import toast from 'react-hot-toast';
import AuthCard from '../components/auth/AuthCard';
import AuthInput from '../components/auth/AuthInput';
import SocialAuthButton from '../components/auth/SocialAuthButton';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/format';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handleChange = (event) => { setForm((previous) => ({ ...previous, [event.target.name]: event.target.value })); setError(''); };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!form.name.trim()) { setError('Vui lòng nhập họ và tên'); return; }
    if (form.password !== form.confirmPassword) { setError('Mật khẩu xác nhận không khớp'); return; }
    if (form.password.length < 6) { setError('Mật khẩu phải có ít nhất 6 ký tự'); return; }
    if (!accepted) { setError('Vui lòng xác nhận đồng ý với điều khoản sử dụng và chính sách bảo mật'); return; }
    setLoading(true); setError('');
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      toast.success('Đăng ký thành công!'); navigate('/dashboard');
    } catch (failure) { const message = getErrorMessage(failure); setError(message); toast.error(message); }
    finally { setLoading(false); }
  };
  return <AuthCard title="Đăng ký tài khoản" subtitle="Tạo tài khoản để bắt đầu quản lý tài chính cá nhân của bạn.">
    <form className="auth-form" onSubmit={handleSubmit} aria-busy={loading}>
      <AuthInput label="Họ và tên" name="name" icon={LuUserRound} placeholder="Nhập họ và tên của bạn" value={form.name} onChange={handleChange} required autoComplete="name" />
      <AuthInput label="Email" name="email" type="email" icon={LuMail} placeholder="Nhập địa chỉ email" value={form.email} onChange={handleChange} required autoComplete="email" />
      <AuthInput label="Mật khẩu" name="password" type="password" placeholder="Tối thiểu 6 ký tự" value={form.password} onChange={handleChange} required autoComplete="new-password" />
      <AuthInput label="Xác nhận mật khẩu" name="confirmPassword" type="password" placeholder="Nhập lại mật khẩu" value={form.confirmPassword} onChange={handleChange} required autoComplete="new-password" />
      <label className="auth-terms"><input type="checkbox" checked={accepted} onChange={(event) => { setAccepted(event.target.checked); setError(''); }} required /><span>Tôi đồng ý với <span className="auth-terms-text">Điều khoản sử dụng</span> và <span className="auth-terms-text">Chính sách bảo mật</span></span></label>
      <p className="auth-feature-note">Tài liệu điều khoản và chính sách chưa được cung cấp.</p>
      {error && <p className="auth-form-error" role="alert">{error}</p>}
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}<LuArrowRight /></button>
    </form>
    <SocialAuthButton registering /><p className="auth-switch">Đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link></p>
  </AuthCard>;
}
