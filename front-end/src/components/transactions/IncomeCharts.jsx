import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LuChartNoAxesCombined, LuChartPie } from 'react-icons/lu';
import { formatCurrency, formatDate } from '../../utils/format';
import { localDate } from '../../utils/finance';

const colors = ['#10b981', '#60a5fa', '#a78bfa', '#fbbf24', '#2dd4bf', '#94a3b8'];
const axisMoney = (value) => value >= 1e6 ? `${+(value / 1e6).toFixed(1)}M` : value >= 1e3 ? `${+(value / 1e3).toFixed(1)}k` : value;

export default function IncomeCharts({ transactions, loading, error, scopeLabel }) {
  const byDate = new Map(), bySource = new Map();
  transactions.forEach((item) => {
    const day = localDate(item.date), id = item.category?.id || item.category?._id || 'other';
    byDate.set(day, (byDate.get(day) || 0) + Number(item.amount));
    const source = bySource.get(id) || { id, name: item.category?.name || 'Khác', amount: 0 };
    source.amount += Number(item.amount); bySource.set(id, source);
  });
  const trend = [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([day, amount]) => ({ day, amount }));
  const sources = [...bySource.values()].sort((a, b) => b.amount - a.amount);
  const total = sources.reduce((sum, item) => sum + item.amount, 0);
  const empty = (Icon, message) => <div className="income-chart-empty">{loading ? <div className="income-loading-bars" aria-label="Đang tải biểu đồ"><i /><i /><i /><i /></div> : <Icon size={34} />}<strong>{loading ? 'Đang tải thu nhập...' : error ? 'Chưa tải được dữ liệu' : message}</strong><p>{loading ? 'Đang tổng hợp dữ liệu của bạn' : error ? 'Vui lòng thử tải lại danh sách giao dịch.' : 'Thêm khoản thu hoặc thay đổi bộ lọc để xem phân tích.'}</p></div>;
  return <div className="income-charts">
    <section className="dashboard-panel"><div className="panel-heading"><div><h2>Thu nhập theo thời gian</h2><p>{scopeLabel} · Tổng hợp theo ngày có giao dịch</p></div><span className="income-chart-key"><i />Thu nhập</span></div>{!loading && !error && trend.length ? <div className="income-trend"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 16, left: -12, right: 18, bottom: 4 }}><defs><linearGradient id="income-trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={.25} /><stop offset="100%" stopColor="#10b981" stopOpacity={.015} /></linearGradient></defs><CartesianGrid stroke="#eef2f7" vertical={false} /><XAxis dataKey="day" tickFormatter={(day) => day.slice(5).split('-').reverse().join('/')} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} minTickGap={28} /><YAxis tickFormatter={axisMoney} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} /><Tooltip formatter={(amount) => formatCurrency(amount)} labelFormatter={(day) => formatDate(`${day}T12:00:00+07:00`)} contentStyle={{ borderRadius: 12, borderColor: '#e7ecf3', fontSize: 12 }} /><Area type="linear" dataKey="amount" name="Thu nhập" stroke="#10b981" strokeWidth={2.5} fill="url(#income-trend-fill)" dot={{ r: 3, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : empty(LuChartNoAxesCombined, 'Chưa có khoản thu trong kỳ này')}</section>
    <section className="dashboard-panel" id="income-sources"><div className="panel-heading"><div><h2>Thu nhập theo nguồn</h2><p>Tỷ trọng các nguồn thu trong bộ lọc</p></div></div>{!loading && !error && sources.length ? <div className="income-source-layout"><div className="income-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={sources} dataKey="amount" nameKey="name" innerRadius="66%" outerRadius="91%" paddingAngle={2} isAnimationActive={false}>{sources.map((source, index) => <Cell key={source.id} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(amount) => formatCurrency(amount)} contentStyle={{ borderRadius: 12, borderColor: '#e7ecf3', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="income-donut-center"><span>Tổng thu</span><strong>{formatCurrency(total)}</strong></div></div><div className="income-source-legend">{sources.map((source, index) => <div className="income-source" key={source.id}><div><i style={{ background: colors[index % colors.length] }} /><strong>{source.name}</strong><small>{Math.round(source.amount / total * 100)}%</small></div><span>{formatCurrency(source.amount)}</span><div className="income-source-track"><i style={{ width: `${source.amount / total * 100}%`, background: colors[index % colors.length] }} /></div></div>)}</div></div> : empty(LuChartPie, 'Chưa có dữ liệu nguồn thu')}</section>
  </div>;
}
