import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '../../utils/format';

const colors = ['#fb607f', '#fbbf24', '#60a5fa', '#34d399', '#a78bfa'];
const moneyTick = (value) => Math.abs(value) >= 1e6 ? `${+(value / 1e6).toFixed(1)}M` : Math.abs(value) >= 1e3 ? `${+(value / 1e3).toFixed(1)}k` : value;

export function ReportCategories({ categories }) {
  const total = categories.reduce((sum, item) => sum + item.amount, 0);
  return total > 0 ? <div className="reports-category-layout"><div className="reports-donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="amount" nameKey="category" innerRadius="65%" outerRadius="92%" paddingAngle={2} isAnimationActive={false}>{categories.map((item, index) => <Cell key={item.categoryId || item.category} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, borderColor: '#e7ecf3', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="reports-donut-center"><span>Tổng chi tiêu</span><strong>{formatCurrency(total)}</strong></div></div><div className="reports-category-legend">{categories.map((item, index) => <div key={item.categoryId || item.category}><i style={{ background: colors[index % colors.length] }} /><span>{item.category}</span><b>{formatCurrency(item.amount)}</b><small>{(item.amount / total * 100).toFixed(1)}%</small></div>)}</div></div> : <ReportEmpty text="Chưa có chi tiêu trong kỳ đã chọn" />;
}

export function ReportBalance({ monthly }) {
  return monthly.some((item) => item.income || item.expense) ? <div className="reports-balance-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}><defs><linearGradient id="reports-balance-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.23} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={.02} /></linearGradient></defs><CartesianGrid stroke="#edf1f7" vertical={false} /><XAxis dataKey="monthLabel" tickFormatter={(value) => value.slice(5) + '/' + value.slice(0, 4)} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><YAxis width={55} tickFormatter={moneyTick} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="4 4" /><Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12, borderColor: '#e7ecf3', fontSize: 12 }} /><Area type="linear" dataKey="balance" name="Số dư thu − chi" stroke="#8b5cf6" fill="url(#reports-balance-fill)" strokeWidth={2.5} dot={{ r: 3, fill: '#8b5cf6' }} isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : <ReportEmpty text="Chưa có dữ liệu để phân tích số dư" />;
}

export function ReportTopCategories({ categories }) {
  const total = categories.reduce((sum, item) => sum + item.amount, 0);
  return categories.length ? <div className="reports-top-list">{categories.slice(0, 5).map((item, index) => <div className="reports-top-row" key={item.categoryId || item.category}><span className="reports-rank" style={{ color: colors[index], background: `${colors[index]}18` }}>{index + 1}</span><div><div className="reports-top-copy"><strong>{item.category}</strong><span>{formatCurrency(item.amount)}</span><small>{total ? (item.amount / total * 100).toFixed(1) : 0}%</small></div><div className="reports-track"><i style={{ width: `${total ? item.amount / total * 100 : 0}%`, background: colors[index] }} /></div></div></div>)}</div> : <ReportEmpty text="Chưa có danh mục chi tiêu để xếp hạng" />;
}

export function ReportEmpty({ text }) {
  return <div className="reports-empty"><div className="reports-empty-bars" aria-hidden="true"><i /><i /><i /></div><strong>{text}</strong><p>Chọn kỳ khác hoặc thêm giao dịch để xem báo cáo.</p></div>;
}
