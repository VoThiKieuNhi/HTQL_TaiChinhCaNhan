import { formatCurrency } from '../../utils/format';
import { ReportEmpty } from './ReportCharts';

export default function ReportComparison({ current, previous, label, previousLabel }) {
  const available = current.income || current.expense;
  const priorAvailable = previous.income || previous.expense;
  return <section className="dashboard-panel reports-comparison"><div className="panel-heading"><div><h2>So sánh với kỳ trước</h2><p>{label} so với {previousLabel}</p></div></div>{available && priorAvailable ? <><div className="reports-comparison-grid">{[['income', 'Thu nhập'], ['expense', 'Chi tiêu'], ['balance', 'Số dư']].map(([key, title]) => {
    const difference = current[key] - previous[key];
    return <div key={key}><span>{title}</span><strong>{formatCurrency(current[key])}</strong><small>Kỳ trước: {formatCurrency(previous[key])}</small><b className={difference === 0 ? '' : (key === 'expense' ? difference < 0 : difference > 0) ? 'reports-positive' : 'reports-negative'}>{difference > 0 ? '+' : ''}{formatCurrency(difference)}{previous[key] > 0 && <> ({difference > 0 ? '+' : ''}{(difference / previous[key] * 100).toFixed(1)}%)</>}</b></div>;
  })}</div><p className="reports-insight">{current.balance >= 0 ? 'Thu nhập đủ bù chi tiêu trong kỳ này.' : `Chi tiêu vượt thu nhập ${formatCurrency(-current.balance)} trong kỳ này.`} {current.expense > previous.expense ? 'Chi tiêu tăng so với kỳ trước.' : current.expense < previous.expense ? 'Chi tiêu giảm so với kỳ trước.' : 'Chi tiêu bằng kỳ trước.'}</p></> : <ReportEmpty text="Chưa đủ dữ liệu ở hai kỳ để so sánh" />}</section>;
}

