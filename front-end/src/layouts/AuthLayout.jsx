import { Outlet, useLocation, Link } from 'react-router-dom';
import { IoWallet } from 'react-icons/io5';
import AuthHero from '../components/auth/AuthHero';
import '../styles/auth.css';
import '../styles/admin-stability.css';

export default function AuthLayout() {
  const { pathname } = useLocation();
  if (pathname === '/login' || pathname === '/register' || pathname === '/forgot-password') {
    const registering = pathname === '/register';
    return <div className={`auth-page${registering ? ' auth-register' : ''}`}>
      <div className="auth-shell"><section className="auth-introduction">
        <header className="auth-brand-row"><Link className="auth-brand" to="/login"><span className="auth-wallet-logo"><IoWallet /></span><span><strong>Tài Chính Cá Nhân</strong><small>Quản lý chi tiêu thông minh</small></span></Link></header>
        <AuthHero registering={registering} />
      </section><main className="auth-form-column"><Outlet key={pathname} /></main></div>
    </div>;
  }
  return <div className="admin-login-page"><Outlet /></div>;
}
