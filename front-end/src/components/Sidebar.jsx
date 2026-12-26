import { Link, useLocation } from 'react-router-dom';
import { LuHouse, LuArrowLeftRight, LuCoins, LuWallet, LuFolderClosed, LuChartPie, LuGoal, LuHistory, LuUserRound, LuSettings, LuLogOut, LuShield, LuX, LuTrendingUp, LuLandmark } from 'react-icons/lu';
import { useAuth } from '../hooks/useAuth';

const items = [
  ['/dashboard', 'Trang chủ', LuHouse],
  ['/transactions', 'Giao dịch', LuArrowLeftRight],
  ['/income', 'Thu nhập', LuCoins],
  ['/expenses', 'Chi tiêu', LuWallet],
  ['/categories', 'Danh mục', LuFolderClosed],
  ['/budgets', 'Ngân sách', LuWallet],
  ['/bank-connections', 'Ngân hàng', LuLandmark],
  ['/reports', 'Báo cáo thống kê', LuChartPie],
  ['/goals', 'Mục tiêu tài chính', LuGoal],
  ['/history', 'Lịch sử giao dịch', LuHistory],
];

export default function Sidebar({ isOpen, onClose }) {
  const { isAdmin, logout } = useAuth();
  const location = useLocation();
  const current = location.pathname;
  const navItem = ([to, label, Icon]) => <Link key={to} to={to} onClick={onClose} className={`finance-nav-link ${current === to ? 'active' : ''}`} aria-current={current === to ? 'page' : undefined}><Icon size={21} /><span>{label}</span></Link>;
  return <>
    {isOpen && <button className="finance-backdrop" onClick={onClose} aria-label="Đóng menu" />}
    <aside className={`finance-sidebar ${isOpen ? 'is-open' : ''}`} aria-label="Điều hướng chính">
      <Link to="/dashboard" className="finance-brand" onClick={onClose}><span className="brand-icon"><LuWallet size={30} /></span><span><strong>Tài Chính Cá Nhân</strong><small>Quản lý chi tiêu thông minh</small></span></Link>
      <button className="sidebar-close" onClick={onClose} aria-label="Đóng menu"><LuX size={22} /></button>
      <nav>{items.map(navItem)}<p className="nav-caption">KHÁC</p>{navItem(['/profile', 'Thông tin cá nhân', LuUserRound])}{navItem(['/settings', 'Cài đặt tài khoản', LuSettings])}<button className="finance-nav-link" onClick={logout}><LuLogOut size={21} /><span>Đăng xuất</span></button>{isAdmin && <Link className="finance-nav-link" to="/admin/dashboard" onClick={() => { sessionStorage.removeItem('pfm_allow_user_app'); onClose(); }}><LuShield size={21} />Trang Admin</Link>}</nav>
      <div className="sidebar-promo"><p>Quản lý chi tiêu<br /><strong>Hôm nay</strong><br />vì một tương lai<br />tốt hơn!</p><LuTrendingUp className="promo-arrow" size={86} /><div className="promo-bars" aria-hidden="true"><i /><i /><i /><i /></div><span className="promo-coin">₫</span></div>
    </aside>
  </>;
}


