import { useEffect, useState } from 'react';
import {
  IoPeople,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoSwapHorizontal,
} from 'react-icons/io5';
import * as adminApi from '../../api/adminApi';
import PageHeader from '../../components/PageHeader';
import PageLoader from '../../components/PageLoader';
import StatCard from '../../components/StatCard';
import { getErrorMessage } from '../../utils/format';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export default function AdminDashboardPage() {
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      setLoading(true); setError('');
      try {
        const { data } = await adminApi.getAdminDashboard();
        if (active) setDashboard(data.data.dashboard);
      } catch (error) {
        if (active) setError(getErrorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDashboard();
    return () => { active = false; };
  }, [retry]);

  if (loading) {
    return <PageLoader label="Đang tải thống kê hệ thống..." />;
  }

  if (error) return <div role="alert" className="dashboard-error">{error} <button onClick={() => setRetry(value => value + 1)}>Thử lại</button></div>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan hệ thống"
        description="Thống kê người dùng và giao dịch trên toàn hệ thống"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          title="Tổng người dùng"
          value={String(dashboard?.totalUsers ?? 0)}
          icon={IoPeople}
          variant="balance"
        />
        <StatCard
          title="Đang hoạt động"
          value={String(dashboard?.activeUsers ?? 0)}
          icon={IoCheckmarkCircle}
          variant="income"
        />
        <StatCard
          title="Đã khóa"
          value={String(dashboard?.inactiveUsers ?? 0)}
          icon={IoCloseCircle}
          variant="expense"
        />
        <StatCard
          title="Tổng giao dịch"
          value={String(dashboard?.totalTransactions ?? 0)}
          icon={IoSwapHorizontal}
        />
      </div>

      <div className="admin-dashboard-grid">
      <section className="admin-panel"><h3>Trạng thái tài khoản</h3><p>Phân bố người dùng trên hệ thống</p>
        {dashboard?.totalUsers > 0 ? <><div className="admin-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{name:'Đang hoạt động',value:dashboard.activeUsers ?? 0},{name:'Đã khóa',value:dashboard.inactiveUsers ?? 0}]} isAnimationActive={false} dataKey="value" innerRadius="60%" outerRadius="85%" paddingAngle={3}><Cell fill="#34d399" /><Cell fill="#fb7185" /></Pie><Tooltip contentStyle={{borderRadius:14,borderColor:'#e2e8f0'}} /></PieChart></ResponsiveContainer></div><div className="admin-chart-legend"><span><i style={{background:'#34d399'}} />Đang hoạt động: {dashboard.activeUsers}</span><span><i style={{background:'#fb7185'}} />Đã khóa: {dashboard.inactiveUsers}</span></div></> : <div className="admin-chart-empty">Chưa có dữ liệu người dùng để hiển thị.</div>}
      </section>
      <div className="admin-panel admin-management-intro">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Trung tâm quản trị
        </h3>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          Sử dụng mục <strong>Quản lý người dùng</strong> để khóa hoặc mở khóa
          tài khoản. Người dùng bị khóa sẽ không thể đăng nhập cho đến khi được
          kích hoạt lại.
        </p>
        <Link className="admin-primary-link" to="/admin/users">Quản lý người dùng →</Link>
      </div>
      </div>
    </div>
  );
}
