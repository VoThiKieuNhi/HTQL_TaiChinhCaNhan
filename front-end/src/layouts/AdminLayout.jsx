import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '../components/AdminSidebar';
import '../styles/admin-stability.css';
import { useAuth } from '../hooks/useAuth';
import { IoMenu, IoShieldCheckmarkOutline } from 'react-icons/io5';

const pageTitles = {
  '/admin/dashboard': 'Tổng quan hệ thống',
  '/admin/users': 'Quản lý người dùng',
};

export default function AdminLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || 'Admin Panel';

  return (
    <div className="admin-shell flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-topbar"><div><button className="admin-menu-button" aria-label="Mở menu" onClick={() => setSidebarOpen(true)}><IoMenu /></button><h2>{title}</h2></div><div className="admin-identity"><span className="admin-avatar">{user?.avatar ? <img src={user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user?.name?.charAt(0)?.toUpperCase() || 'A'}</span><div><strong>{user?.name}</strong><small>{user?.email}</small></div><span className="admin-role-label"><IoShieldCheckmarkOutline /> Admin</span></div></header>

        <main className="flex-1 overflow-x-hidden p-3 sm:p-4 md:p-5 lg:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
