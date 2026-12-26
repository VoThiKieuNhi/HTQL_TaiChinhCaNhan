import { useCallback, useState } from 'react';
import { LuCoins, LuWallet, LuChartNoAxesCombined, LuPiggyBank, LuCalendarDays } from 'react-icons/lu';
import * as statisticsApi from '../api/statisticsApi';
import { useFinanceQuery } from '../hooks/useFinanceQuery';
import SummaryCard from '../components/dashboard/SummaryCard';
import MonthlyBarChart from '../components/charts/MonthlyBarChart';
import { ReportCategories, ReportBalance, ReportTopCategories, ReportEmpty } from '../components/reports/ReportCharts';
import ReportComparison from '../components/reports/ReportComparison';
import { formatCurrency, getErrorMessage } from '../utils/format';
import { currentMonth } from '../utils/finance';
import '../styles/reports.css';

const totals = (rows) => rows.reduce((sum, item) => ({ income: sum.income + item.income, expense: sum.expense + item.expense, balance: sum.balance + item.income - item.expense }), { income: 0, expense: 0, balance: 0 });
export default function ReportsPage() {
  const today = currentMonth();
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState('');
  const request = useCallback(async () => {
    const priorYearNeeded = year > 1900 && (!month || Number(month) === 1);
    const [monthly, categories, previousYear] = await Promise.all([
      statisticsApi.getMonthlyStatistics({ year }),
      statisticsApi.getCategoryStatistics({ year, ...(month ? { month: Number(month) } : {}), type: 'expense' }),
      priorYearNeeded ? statisticsApi.getMonthlyStatistics({ year: year - 1 }) : Promise.resolve(null),
    ]);
    return { monthly: monthly.data.data.monthly, categories: categories.data.data.categories, previous: previousYear?.data.data.monthly || [] };
  }, [year, month]);
  const { data, error, loading, refresh } = useFinanceQuery(request);
  const selected = (data?.monthly || []).filter((item) => !month || item.month === Number(month));
  const previous = !month ? data?.previous || [] : Number(month) === 1 ? (data?.previous || []).filter((item) => item.month === 12) : (data?.monthly || []).filter((item) => item.month === Number(month) - 1);
  const currentTotals = totals(selected), previousTotals = totals(previous);
  const categories = [...(data?.categories || [])].sort((a, b) => b.amount - a.amount);
  const scope = month ? `Tháng ${month}/${year}` : `Năm ${year}`;
  const previousLabel = !month ? `năm ${year - 1}` : Number(month) === 1 ? `tháng 12/${year - 1}` : `tháng ${Number(month) - 1}/${year}`;
  const hasData = selected.some((item) => item.income || item.expense);
  const value = (amount) => loading || error ? '—' : formatCurrency(amount);
  return <div className="reports-page">
    <div className="reports-toolbar"><div className="reports-period-label"><LuCalendarDays /><div><strong>Tổng quan tài chính</strong><span>{scope} · Số liệu từ giao dịch của bạn</span></div></div><div className="reports-filters"><button onClick={() => { setYear(Number(today.slice(0, 4))); setMonth(String(Number(today.slice(5)))); }}>Tháng này</button><select aria-label="Tháng báo cáo" value={month} onChange={(event) => setMonth(event.target.value)}><option value="">Cả năm</option>{Array.from({ length: 12 }, (_, index) => <option key={index} value={index + 1}>Tháng {index + 1}</option>)}</select><select aria-label="Năm báo cáo" value={year} onChange={(event) => setYear(Number(event.target.value))}>{Array.from({ length: Math.max(2050, Number(today.slice(0, 4))) - 1899 }, (_, index) => Math.max(2050, Number(today.slice(0, 4))) - index).map((number) => <option key={number}>{number}</option>)}</select></div></div>
    <div className="summary-grid reports-summary">
      <SummaryCard title="Tổng thu nhập" value={value(currentTotals.income)} icon={LuCoins} tone="green" detail={scope} to="#reports-monthly" />
      <SummaryCard title="Tổng chi tiêu" value={value(currentTotals.expense)} icon={LuWallet} tone="rose" detail={scope} to="#reports-categories" />
      <SummaryCard title="Số dư" value={value(currentTotals.balance)} icon={LuChartNoAxesCombined} tone="blue" detail="Thu nhập − chi tiêu trong kỳ" to="#reports-balance" />
      <SummaryCard title="Tỷ lệ tiết kiệm" value={loading || error || currentTotals.income <= 0 ? '—' : `${(currentTotals.balance / currentTotals.income * 100).toFixed(1)}%`} icon={LuPiggyBank} tone="purple" detail={currentTotals.income > 0 ? '(Thu − chi) / thu nhập' : 'Chưa có thu nhập để tính tỷ lệ'} to="#reports-comparison" />
    </div>
    {error ? <div className="dashboard-error" role="alert">Không tải được báo cáo: {getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div> : loading ? <div className="reports-skeleton" role="status" aria-label="Đang tải báo cáo"><div /><div /><div /><div /></div> : <>
      <div className="reports-chart-grid"><section className="dashboard-panel" id="reports-monthly"><div className="panel-heading"><div><h2>Thu nhập và chi tiêu theo tháng</h2><p>{scope} · Thu nhập xanh lá, chi tiêu hồng</p></div></div>{hasData ? <MonthlyBarChart light data={selected.map((item) => ({ name: `T${item.month}/${item.year}`, Thu: item.income, Chi: item.expense }))} /> : <ReportEmpty text="Chưa có thu chi trong kỳ đã chọn" />}</section><section className="dashboard-panel" id="reports-categories"><div className="panel-heading"><div><h2>Chi tiêu theo danh mục</h2><p>Chỉ tính giao dịch chi tiêu · {scope}</p></div></div><ReportCategories categories={categories} /></section></div>
      <div className="reports-chart-grid"><section className="dashboard-panel" id="reports-balance"><div className="panel-heading"><div><h2>Xu hướng số dư</h2><p>Thu nhập trừ chi tiêu từng tháng, không phải số dư tài khoản lũy kế</p></div></div><ReportBalance monthly={selected} /></section><section className="dashboard-panel"><div className="panel-heading"><div><h2>Top 5 danh mục chi tiêu</h2><p>Tỷ trọng trên tổng chi tiêu trong kỳ</p></div></div><ReportTopCategories categories={categories} /></section></div>
      <div id="reports-comparison"><ReportComparison current={currentTotals} previous={previousTotals} label={scope} previousLabel={previousLabel} /></div>
      {year === Number(today.slice(0, 4)) && (!month || Number(month) === Number(today.slice(5))) && <p className="reports-period-note">Kỳ hiện tại chưa kết thúc; kỳ trước được tính trọn kỳ. Các giao dịch có ngày tương lai, nếu có, vẫn thuộc kỳ đã chọn.</p>}
    </>}
  </div>;
}
