import { useEffect, useState } from 'react';
import { LuCoins, LuWallet, LuPiggyBank, LuGoal } from 'react-icons/lu';
import * as dashboardApi from '../api/dashboardApi';
import * as statisticsApi from '../api/statisticsApi';
import * as transactionApi from '../api/transactionApi';
import { getBudgets } from '../api/budgetApi';
import { getGoals } from '../api/goalApi';
import { useFinanceRevision } from '../hooks/useFinanceQuery';
import SummaryCard from '../components/dashboard/SummaryCard';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import { RecentTransactions, MonthlyBudgets, FinancialGoals } from '../components/dashboard/DashboardLists';
import { currentMonth } from '../utils/finance';
import { formatCurrency } from '../utils/format';

export default function DashboardPage() {
  const [data, setData] = useState({ dashboard: null, monthly: [], transactions: [], budgets: [], goals: [] });
  const revision = useFinanceRevision();
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const [year, month] = currentMonth().split('-').map(Number);
    Promise.allSettled([
      dashboardApi.getDashboard(), statisticsApi.getMonthlyStatistics(),
      transactionApi.getTransactions(), getBudgets({ month, year }),
      getGoals(),
    ]).then((results) => {
      if (!active) return;
      const payload = (i) => results[i].status === 'fulfilled' ? results[i].value.data.data : null;
      setData({ dashboard: payload(0)?.dashboard, monthly: payload(1)?.monthly || [], transactions: payload(2)?.transactions || [], budgets: payload(3) || [], goals: payload(4)?.goals || [] });
      setErrors(results.flatMap((r, i) => r.status === 'rejected' ? [['số dư', 'thống kê', 'giao dịch', 'ngân sách', 'mục tiêu'][i]] : []));
      setLoading(false);
    });
    return () => { active = false; };
  }, [reload, revision]);

  if (loading) return <div className="dashboard-skeleton" role="status" aria-label="Đang tải tổng quan"><div /><div /><div /><div /><section /><section /></div>;

  const [year, month] = currentMonth().split('-').map(Number);
  const target = data.goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const saved = data.goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
  const progress = target ? Math.min(100, Math.round(saved / target * 100)) : 0;
  const current = data.monthly.find((m) => m.year === year && m.month === month);
  const previousDate = new Date(year, month - 2, 1);
  const previous = data.monthly.find((m) => m.year === previousDate.getFullYear() && m.month === previousDate.getMonth() + 1);
  const trend = (key) => {
    if (errors.includes('thống kê')) return 'Chưa tải được dữ liệu';
    if (!previous?.[key]) return 'Trong tháng này';
    const change = ((current?.[key] || 0) - previous[key]) / previous[key] * 100;
    return `${change >= 0 ? '↑' : '↓'} ${Math.abs(change).toFixed(0)}% so với tháng trước`;
  };

  return <div className="finance-dashboard">
    {errors.length > 0 && <div className="dashboard-error" role="alert">Chưa tải được {errors.join(', ')}. <button onClick={() => { setLoading(true); setReload((n) => n + 1); }}>Thử lại</button></div>}
    <div className="summary-grid">
      <SummaryCard title="Số dư hiện tại" value={data.dashboard ? formatCurrency(data.dashboard.balance) : '—'} icon={LuPiggyBank} tone="blue" featured detail="Tổng thu − tổng chi trong tháng này" series={data.monthly.map((m) => m.balance)} to="/transactions" />
      <SummaryCard title="Tổng thu nhập" value={errors.includes('thống kê') ? '—' : formatCurrency(current?.income || 0)} icon={LuCoins} tone="green" detail={trend('income')} series={data.monthly.map((m) => m.income)} to="/transactions?type=income" />
      <SummaryCard title="Tổng chi tiêu" value={errors.includes('thống kê') ? '—' : formatCurrency(current?.expense || 0)} icon={LuWallet} tone="rose" detail={trend('expense')} series={data.monthly.map((m) => m.expense)} to="/transactions?type=expense" />
      <SummaryCard title="Mục tiêu tiết kiệm" value={errors.includes('mục tiêu') ? '—' : target ? `${progress}%` : 'Chưa thiết lập'} icon={LuGoal} tone="purple" detail={target ? `${formatCurrency(saved)} / ${formatCurrency(target)}` : 'Bắt đầu từ những mục tiêu nhỏ'} progress={progress} to="/goals" />
    </div>
    <DashboardCharts monthly={data.monthly} transactions={data.transactions} transactionError={errors.includes('giao dịch')} statisticsError={errors.includes('thống kê')} />
    <div className="dashboard-bottom">
      <RecentTransactions transactions={data.transactions} error={errors.includes('giao dịch')} />
      <MonthlyBudgets budgets={data.budgets} error={errors.includes('ngân sách')} />
      <FinancialGoals goals={data.goals} error={errors.includes('mục tiêu')} />
    </div>
  </div>;
}

