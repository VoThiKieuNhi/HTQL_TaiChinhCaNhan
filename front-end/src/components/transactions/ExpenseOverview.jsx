import { useCallback } from 'react';
import { LuWallet, LuCalendarDays, LuChartPie, LuReceiptText } from 'react-icons/lu';
import { getTransactions } from '../../api/transactionApi';
import { useFinanceQuery } from '../../hooks/useFinanceQuery';
import SummaryCard from '../dashboard/SummaryCard';
import { currentMonth, periodParams } from '../../utils/finance';
import { formatCurrency, getErrorMessage } from '../../utils/format';

export default function ExpenseOverview() {
  const month = currentMonth();
  const [year, number] = month.split('-').map(Number);
  const previous = `${number === 1 ? year - 1 : year}-${String(number === 1 ? 12 : number - 1).padStart(2, '0')}`;
  const request = useCallback(async () => {
    const [current, prior] = await Promise.all([getTransactions({ ...periodParams(month), type: 'expense' }), getTransactions({ ...periodParams(previous), type: 'expense' })]);
    return { current: current.data.data.transactions, prior: prior.data.data.transactions };
  }, [month, previous]);
  const { data, loading, error, refresh } = useFinanceQuery(request);
  const sum = (items) => items.reduce((amount, item) => amount + Number(item.amount), 0);
  const total = sum(data?.current || []), last = sum(data?.prior || []);
  const sources = Object.values((data?.current || []).reduce((groups, item) => {
    const id = item.category?.id || item.category?._id || 'other';
    groups[id] ||= { name: item.category?.name || 'Khác', amount: 0 };
    groups[id].amount += Number(item.amount); return groups;
  }, {})).sort((a, b) => b.amount - a.amount);
  const pending = loading || error;
  const trend = last > 0 ? `${total >= last ? '↑' : '↓'} ${Math.abs((total - last) / last * 100).toFixed(1)}% so với tháng trước` : 'Chưa có chi tiêu tháng trước để so sánh';
  return <section aria-label="Tổng quan chi tiêu tháng hiện tại" className="expense-overview">
    <div className="summary-grid">
      <SummaryCard title="Tổng chi tháng này" value={pending ? '—' : formatCurrency(total)} icon={LuWallet} tone="rose" detail={pending ? (error ? 'Không tải được dữ liệu' : 'Đang tải tổng quan') : trend} to={`/expenses?month=${month}#transaction-list`} />
      <SummaryCard title="Chi tháng trước" value={pending ? '—' : formatCurrency(last)} icon={LuCalendarDays} tone="blue" detail={`Tháng ${previous.split('-').reverse().join('/')}`} to={`/expenses?month=${previous}#transaction-list`} />
      <SummaryCard title="Danh mục chi nhiều nhất" value={pending ? '—' : sources[0]?.name || 'Chưa có chi tiêu'} icon={LuChartPie} tone="purple" detail={pending ? (error ? 'Không tải được dữ liệu' : 'Đang tải tổng quan') : sources.length ? `${formatCurrency(sources[0].amount)} trong tháng này` : 'Thêm khoản chi đầu tiên của bạn'} to="#expense-sources" />
      <SummaryCard title="Số giao dịch chi" value={pending ? '—' : String(data.current.length)} icon={LuReceiptText} tone="rose" detail={`Tháng ${month.split('-').reverse().join('/')}`} to={`/expenses?month=${month}#transaction-list`} />
    </div>
    <p className="expense-overview-note">Tổng quan tháng {number}/{year}. Bộ lọc bên dưới áp dụng cho biểu đồ và danh sách.</p>
    {error && <div className="dashboard-error" role="alert">Không tải được tổng quan: {getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div>}
  </section>;
}

