import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { currentMonth, localDate } from '../../utils/finance';
import { formatCurrency } from '../../utils/format';

const colors = ['#ff607c', '#ffbf3f', '#39c58e', '#68caff', '#ac83f6', '#aeb6c5', '#d2d5dd'];

export default function DashboardCharts({ monthly, transactions, transactionError, statisticsError }) {
  const [period, setPeriod] = useState('month');
  const periodMonth = currentMonth();
  const [year, month] = periodMonth.split('-').map(Number);
  const monthTransactions = transactions.filter(tx => localDate(tx.date).slice(0, 7) === periodMonth);
  const weekly = Array.from({ length: Math.ceil(new Date(year, month, 0).getDate() / 7) }, (_, i) => ({ name: `Tuần ${i + 1}`, income: 0, expense: 0 }));
  monthTransactions.forEach((tx) => {
    const week = Math.floor((Number(localDate(tx.date).slice(-2)) - 1) / 7);
    if (tx.type === 'income' || tx.type === 'expense') weekly[week][tx.type] += Number(tx.amount) || 0;
  });
  // Aggregate actual expense transactions to avoid inflating the donut.
  const grouped = new Map();
  monthTransactions.filter((tx) => tx.type === 'expense').forEach((tx) => {
    const key = tx.category?.id || tx.category?._id || tx.category?.name || 'uncategorized';
    const item = grouped.get(key) || { key, name: tx.category?.name || 'Khác', amount: 0 };
    item.amount += Number(tx.amount) || 0;
    grouped.set(key, item);
  });
  const categories = [...grouped.values()].filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = categories.reduce((sum, c) => sum + c.amount, 0);
  const chart = period === 'month' ? weekly : monthly.map((m) => ({ ...m, name: `${m.month}/${String(m.year).slice(-2)}` }));
  const chartError = period === 'month' ? transactionError : statisticsError;

  return <div className="dashboard-charts" id="statistics">
    <section className="dashboard-panel income-chart"><div className="panel-heading"><h2>{period === 'month' ? 'Thu chi trong tháng' : 'Thu chi theo tháng'}</h2><div className="chart-controls"><span className="chart-key"><i style={{ background: '#39c58e' }} />Thu nhập</span><span className="chart-key"><i style={{ background: '#ff607c' }} />Chi tiêu</span><select aria-label="Khoảng thời gian biểu đồ" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="month">Tháng này</option><option value="year">12 tháng gần nhất</option></select></div></div>
      {chartError ? <div className="dashboard-empty">Không thể tải biểu đồ. Vui lòng thử lại.</div> : chart.some((m) => m.income || m.expense) ? <div className="bar-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} barGap={6} margin={{ top: 15, right: 2, left: -14, bottom: 0 }}><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#dce3ee' }} tick={{ fill: '#64748b', fontSize: 12 }} dy={8} /><YAxis tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(v) => v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : v} /><Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: '1px solid #e7ecf3', color: '#0f172a' }} cursor={{ fill: '#f4f7fc' }} /><Bar isAnimationActive={false} dataKey="income" name="Thu nhập" fill="#39c58e" radius={[5, 5, 0, 0]} maxBarSize={38} /><Bar isAnimationActive={false} dataKey="expense" name="Chi tiêu" fill="#ff607c" radius={[5, 5, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer></div> : <div className="dashboard-empty"><span className="empty-chart-bars"><i /><i /><i /><i /></span><strong>Chưa có dữ liệu thu chi</strong><p>Thêm giao dịch để theo dõi dòng tiền của bạn.</p></div>}
    </section>
    <section className="dashboard-panel category-chart"><div className="panel-heading"><h2>Tỷ lệ chi tiêu theo danh mục</h2></div><div className="donut-layout"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={total ? categories : [{ name: 'Chưa có dữ liệu', amount: 1 }]} dataKey="amount" innerRadius="64%" outerRadius="92%" startAngle={90} endAngle={-270} stroke="#fff" strokeWidth={2}>{(total ? categories : [{}]).map((c, i) => <Cell key={c.key || i} fill={total ? colors[i % colors.length] : '#edf1f7'} />)}</Pie>{total > 0 && <Tooltip formatter={(v) => formatCurrency(v)} />}</PieChart></ResponsiveContainer><div className="donut-center"><span>Tổng chi tháng này</span><strong>{transactionError ? '—' : formatCurrency(total)}</strong></div></div><div className="category-legend">{transactionError ? <p>Chưa tải được chi tiêu.</p> : total ? categories.map((c, i) => <div className="category-legend-row" key={c.key}><i style={{ background: colors[i % colors.length] }} /><span title={c.name}>{c.name}</span><b>{formatCurrency(c.amount)}</b><small>{Math.round(c.amount / total * 100)}%</small></div>) : <p>Chưa có chi tiêu trong tháng này.</p>}</div></div></section>
  </div>;
}

