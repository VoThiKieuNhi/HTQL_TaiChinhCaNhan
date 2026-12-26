import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '../../utils/format';
import { localDate } from '../../utils/finance';

const colors = ['#39c58e', '#ff607c', '#64b5ff', '#a178ed', '#ffbf3f', '#96a6bf'];
export default function TransactionInsights({ transactions, type }) {
  const byDate = new Map(), byCategory = new Map();
  transactions.forEach((tx) => {
    const day = localDate(tx.date);
    byDate.set(day, (byDate.get(day) || 0) + tx.amount);
    const key = tx.category?.id || 'other';
    const category = byCategory.get(key) || { key, name: tx.category?.name || 'Khác', amount: 0 };
    category.amount += tx.amount; byCategory.set(key, category);
  });
  const trend = [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, amount]) => ({ date, amount }));
  const sources = [...byCategory.values()].sort((a, b) => b.amount - a.amount);
  const maximum = transactions.reduce((max, tx) => Math.max(max, tx.amount), 0);
  const average = transactions.length ? transactions.reduce((sum, tx) => sum + tx.amount, 0) / transactions.length : 0;
  return <div className="dashboard-charts tx-insights">
    <section className="dashboard-panel"><div className="panel-heading"><h2>{type === 'income' ? 'Xu hướng thu nhập' : 'Xu hướng chi tiêu'}</h2><small>Khoản {type === 'income' ? 'thu' : 'chi'} cao nhất: {formatCurrency(maximum)}{type === 'expense' && <> · Trung bình mỗi khoản chi: {formatCurrency(average)}</>}</small></div>{trend.length ? <div className="tx-trend-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ left: 10, right: 10 }}><CartesianGrid stroke="#edf1f7" /><XAxis dataKey="date" tickFormatter={(date) => date.slice(5)} tick={{ fontSize: 11 }} /><YAxis width={65} tickFormatter={(amount) => `${+(amount / 1e6).toFixed(1)}M`} tick={{ fontSize: 11 }} /><Tooltip formatter={formatCurrency} /><Area isAnimationActive={false} dataKey="amount" name={type === 'income' ? 'Thu nhập' : 'Chi tiêu'} stroke={type === 'income' ? '#10b981' : '#f43f5e'} fill={type === 'income' ? '#d1fae5' : '#ffe4e6'} /></AreaChart></ResponsiveContainer></div> : <div className="dashboard-empty">Chưa có dữ liệu để vẽ biểu đồ.</div>}</section>
    <section className="dashboard-panel"><div className="panel-heading"><h2>{type === 'income' ? 'Danh sách nguồn thu' : 'Chi tiêu theo danh mục'}</h2></div>{sources.length ? <><div className="tx-source-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={sources} dataKey="amount" innerRadius={55} outerRadius={80}>{sources.map((source, index) => <Cell key={source.key} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={formatCurrency} /></PieChart></ResponsiveContainer></div>{sources.map((source, index) => <div className="tx-source-row" key={source.key}><i style={{ background: colors[index % colors.length] }} /><span>{source.name}</span><strong>{formatCurrency(source.amount)}</strong></div>)}</> : <div className="dashboard-empty">Chưa có dữ liệu danh mục.</div>}</section>
  </div>;
}

