import NotificationBell from '../NotificationBell';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuMenu, LuSearch, LuChevronDown, LuLogOut, LuUserRound } from 'react-icons/lu';
import { useAuth } from '../../hooks/useAuth';

export default function DashboardHeader({ onMenuClick, title, description, greetingIcon = '👋', searchTarget = '/transactions' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  return <header className="finance-header">
    <button className="mobile-menu" onClick={onMenuClick} aria-label="Mở menu"><LuMenu size={24} /></button>
    <div className="finance-greeting"><span className="greeting-hand" aria-hidden="true">{greetingIcon}</span><div><h1>{title || <>Xin chào, {user?.name || 'bạn'}! <span className="greeting-wave" aria-hidden="true">👋</span></>}</h1><p>{description || 'Cùng quản lý tài chính để đạt được mục tiêu của bạn nhé!'}</p></div></div>
    <div className="header-actions"><form className="finance-search" onSubmit={(e) => { e.preventDefault(); navigate(`${searchTarget}?q=${encodeURIComponent(query.trim())}`); }}><LuSearch size={20} /><input aria-label={searchTarget === '/categories' ? 'Tìm kiếm danh mục' : 'Tìm kiếm giao dịch'} placeholder={searchTarget === '/categories' ? 'Tìm kiếm danh mục...' : 'Tìm kiếm giao dịch...'} value={query} onChange={(e) => setQuery(e.target.value)} /></form>
      <NotificationBell />
      <details className="header-dropdown user-dropdown"><summary><span className="finance-avatar">{user?.avatar ? <img src={user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user?.name?.charAt(0)?.toUpperCase() || 'U'}</span><strong>{user?.name || 'Tài khoản'}</strong><LuChevronDown size={17} /></summary><div className="header-popover"><Link to="/profile"><LuUserRound />Thông tin cá nhân</Link><button onClick={logout}><LuLogOut />Đăng xuất</button></div></details>
    </div>
  </header>;
}


