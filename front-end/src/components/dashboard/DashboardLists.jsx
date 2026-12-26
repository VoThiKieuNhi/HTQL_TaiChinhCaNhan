import { Link } from 'react-router-dom';
import { LuArrowDownUp, LuBanknote, LuCar, LuChartPie, LuGoal, LuPlus, LuShoppingCart, LuUtensils, LuWallet, LuZap } from 'react-icons/lu';
import { formatCurrency, formatDate } from '../../utils/format';

function CategoryIcon({ name = '', income = false }) {
  const normalized = name.toLocaleLowerCase('vi');
  const [Icon, tone] = income ? [LuBanknote, 'green'] : /ăn|uống|thực phẩm/.test(normalized) ? [LuUtensils, 'rose'] : /mua|sắm/.test(normalized) ? [LuShoppingCart, 'amber'] : /xe|chuyển|grab/.test(normalized) ? [LuCar, 'blue'] : /điện|hóa đơn/.test(normalized) ? [LuZap, 'amber'] : [LuWallet, 'blue'];
  return <span className={`list-icon tone-${tone}`}><Icon size={23} /></span>;
}

function Panel({ title, to, children, id }) {
  return <section className="dashboard-panel" id={id}><div className="panel-heading"><h2>{title}</h2>{to && <Link to={to}>Xem tất cả</Link>}</div>{children}</section>;
}

export function RecentTransactions({ transactions, error }) {
  const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  return <Panel title="Giao dịch gần đây" to="/transactions">{recent.length ? <div className="recent-list">{recent.map((tx) => <Link to="/transactions" className="recent-row" key={tx.id || tx._id}><CategoryIcon name={tx.category?.name} income={tx.type === 'income'} /><div className="recent-copy"><strong>{tx.note || tx.category?.name || 'Giao dịch'}</strong><small>{formatDate(tx.date)}</small></div><b className={tx.type === 'income' ? 'income-amount' : 'expense-amount'}>{tx.type === 'income' ? '+' : '−'}{formatCurrency(tx.amount)}</b></Link>)}</div> : <div className="dashboard-empty"><LuArrowDownUp size={35} /><strong>{error ? 'Chưa tải được giao dịch' : 'Chưa có giao dịch'}</strong><p>Các khoản thu chi mới nhất sẽ xuất hiện tại đây.</p>{!error && <Link to="/transactions">Thêm giao dịch đầu tiên →</Link>}</div>}</Panel>;
}

export function MonthlyBudgets({ budgets, error }) {
  return <Panel title="Ngân sách tháng này" to="/budgets">{budgets.length ? <div className="budget-list">{budgets.slice(0, 4).map((budget) => {
    const spent = Number(budget.totalSpent) || 0;
    const limit = Number(budget.amountLimit) || 0;
    const percent = limit > 0 ? Math.round(spent / limit * 100) : 0;
    const over = spent > limit;
    return <div className="budget-row" key={budget._id || budget.id}><CategoryIcon name={budget.categoryName} /><div className="budget-copy"><div><strong>{budget.categoryName || 'Tổng ngân sách'}</strong><small>{formatCurrency(spent)} / {formatCurrency(limit)}</small></div><div className="progress-track" role="progressbar" aria-label={budget.categoryName || 'Tổng ngân sách'} aria-valuenow={Math.min(percent, 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(percent, 100)}%`, background: over ? '#f43f5e' : '#39c58e' }} /></div>{over && <small className="expense-amount">Vượt ngân sách {formatCurrency(spent - limit)}</small>}</div><span className={over ? 'expense-amount' : ''}>{limit ? `${percent}%` : '—'}</span></div>;
  })}</div> : <div className="dashboard-empty"><LuChartPie size={35} /><strong>{error ? 'Chưa tải được ngân sách' : 'Chưa thiết lập ngân sách'}</strong><p>Đặt hạn mức để chủ động hơn với chi tiêu mỗi tháng.</p>{!error && <Link to="/budgets">Thiết lập ngân sách →</Link>}</div>}</Panel>;
}

export function FinancialGoals({ goals = [], error = false }) {
  return <Panel title="Mục tiêu tài chính" id="financial-goals" to="/goals">
    {goals.length ? goals.slice(0, 3).map((goal) => {
      const percent = goal.targetAmount ? Math.min(100, Math.round(goal.currentAmount / goal.targetAmount * 100)) : 0;
      return <Link className="budget-row" to="/goals" key={goal._id}><span className="list-icon tone-purple"><LuGoal size={23} /></span><div className="budget-copy"><div><strong>{goal.name}</strong><small>{formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}</small></div><div className="progress-track"><span style={{ width: `${Math.min(percent, 100)}%`, background: '#9255ef' }} /></div></div><span>{percent}%</span></Link>;
    }) : <div className="goal-placeholder"><span className="goal-orbit"><LuGoal size={42} /></span><h3>{error ? 'Chưa tải được mục tiêu' : 'Mỗi mục tiêu, một bước tiến'}</h3><p>Lên kế hoạch cho những điều bạn mong muốn và từng bước tích lũy.</p><span className="coming-soon">{error ? 'Vui lòng thử lại' : 'Chưa thiết lập'}</span></div>}
    <Link className="new-goal-button" to="/goals"><LuPlus size={20} />Thêm mục tiêu mới</Link>
  </Panel>;
}

