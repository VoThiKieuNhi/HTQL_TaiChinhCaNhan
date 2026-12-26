import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import { useSettings } from '../hooks/useSettings';
import '../styles/dashboard.css';

const pageTitles = {
  '/dashboard': 'Tổng quan',
  '/transactions': 'Giao dịch',
  '/categories': 'Danh mục',
  '/budgets': 'Ngân sách',
  '/bank-connections': 'Ngân hàng liên kết',
  '/profile': 'Thông tin cá nhân',
  '/income': 'Thu nhập',
  '/expenses': 'Chi tiêu',
  '/history': 'Lịch sử giao dịch',
  '/reports': 'Báo cáo thống kê',
  '/goals': 'Mục tiêu tài chính',
  '/settings': 'Cài đặt',
};

const refreshedDescriptions = {
  '/bank-connections': 'Quản lý tài khoản và giao dịch ngân hàng',
  '/settings': 'Tùy chỉnh trải nghiệm sử dụng và thiết lập tài khoản của bạn',
  '/goals': 'Lập kế hoạch, theo dõi tiến độ và chinh phục mục tiêu của bạn',
  '/history': 'Xem lại toàn bộ hoạt động thu chi của bạn',
  '/reports': 'Phân tích tình hình tài chính và xu hướng thu chi của bạn',
  '/expenses': 'Kiểm soát chi tiêu để quản lý tài chính hiệu quả hơn',
  '/income': 'Theo dõi và quản lý các nguồn thu nhập của bạn',
  '/categories': 'Quản lý các danh mục thu nhập và chi tiêu của bạn',
  '/budgets': 'Lập ngân sách, kiểm soát chi tiêu và đạt được mục tiêu tài chính của bạn!',
  '/profile': 'Quản lý thông tin tài khoản và cập nhật để có trải nghiệm tốt hơn nhé!',
};

export default function MainLayout() {
  const { settings } = useSettings();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const isDashboard = pathname === '/dashboard';
  const useFinanceLayout = isDashboard || Boolean(refreshedDescriptions[pathname]) || ['/transactions', '/income', '/expenses', '/history', '/goals', '/reports', '/settings'].includes(pathname);
  useEffect(() => {
    if (!hash) return;
    const scrollToSection = () => {
      const section = document.getElementById(hash.slice(1));
      if (!section) return false;
      section.scrollIntoView({ behavior: 'smooth' });
      return true;
    };
    if (scrollToSection()) return;
    const observer = new MutationObserver(() => { if (scrollToSection()) observer.disconnect(); });
    observer.observe(document.getElementById('root'), { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, hash]);
  const title = pageTitles[pathname] || 'Ví Của Tôi';

  return (
    <div className={`finance-shell flex min-h-screen ${useFinanceLayout ? 'dashboard-shell' : 'bg-slate-50 dark:bg-slate-950'}`}>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:pl-0">
        {useFinanceLayout ? <DashboardHeader title={isDashboard ? undefined : title} description={isDashboard ? undefined : refreshedDescriptions[pathname] || 'Quản lý, theo dõi và kiểm soát tài chính của bạn'} greetingIcon={pathname === '/budgets' ? '🎯' : undefined} searchTarget={pathname === '/categories' ? '/categories' : pathname === '/income' ? '/income' : undefined} onMenuClick={() => setSidebarOpen(true)} /> : <Navbar
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
        />}

        <main className={useFinanceLayout ? 'dashboard-main' : 'flex-1 overflow-x-hidden p-3 sm:p-4 md:p-5 lg:p-6'}>
          <div className={useFinanceLayout ? 'dashboard-container' : 'mx-auto max-w-7xl'}>
            {settings.currency !== 'VND' && <p className="currency-notice">Đang hiển thị ký hiệu {settings.currency}. Số tiền gốc là VND, chưa được quy đổi theo tỷ giá.</p>}
            <Outlet key={pathname} />
          </div>
        </main>
      </div>
    </div>
  );
}




