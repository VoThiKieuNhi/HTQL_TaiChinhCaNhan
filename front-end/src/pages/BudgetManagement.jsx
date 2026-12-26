import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuPlus, LuWallet, LuChartPie, LuTriangleAlert, LuCoins, LuChevronLeft, LuChevronRight, LuSave } from 'react-icons/lu';
import toast from 'react-hot-toast';
import { getCategories } from '../api/categoryApi';
import { getTransactions } from '../api/transactionApi';
import { getBudgets, saveBudget, updateBudget, deleteBudget } from '../api/budgetApi';
import { useFinanceQuery } from '../hooks/useFinanceQuery';
import SummaryCard from '../components/dashboard/SummaryCard';
import Modal from '../components/Modal';
import BudgetProgressRow from '../components/management/BudgetProgressRow';
import { BudgetDonut, BudgetComparison, BudgetTrend } from '../components/management/BudgetCharts';
import CategoryIcon from '../components/management/CategoryIcon';
import { currentMonth, localDate, periodParams } from '../utils/finance';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/format';
import '../styles/management.css';

export default function BudgetManagement() {
  const [period, setPeriod] = useState(currentMonth);
  const [year, month] = period.split('-').map(Number);
  const [form, setForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [removing, setRemoving] = useState(null);
  const request = useCallback(async () => {
    const params = periodParams(period);
    const [budgets, categories, transactions] = await Promise.all([getBudgets(params), getCategories({ type: 'expense' }), getTransactions({ ...params, type: 'expense' })]);
    return { budgets: budgets.data.data || [], categories: categories.data.data.categories, transactions: transactions.data.data.transactions };
  }, [period]);
  const { data, loading, error, refresh } = useFinanceQuery(request);
  const budgets = data?.budgets || [];
  const categoryBudgets = budgets.filter((item) => item.categoryId);
  const overall = budgets.find((item) => !item.categoryId);
  // A total-month limit overlaps category limits, so never add them together.
  const limit = overall ? overall.amountLimit : categoryBudgets.reduce((sum, item) => sum + item.amountLimit, 0);
  const spent = overall ? overall.totalSpent : categoryBudgets.reduce((sum, item) => sum + item.totalSpent, 0);
  const over = categoryBudgets.filter((item) => item.totalSpent > item.amountLimit).length;
  const transactions = (data?.transactions || []).filter((item) => overall || categoryBudgets.some((budget) => budget.categoryId === (item.category?.id || item.category?._id || item.category)));
  const distribution = Object.values(transactions.reduce((result, item) => {
    const id = item.category?.id || item.category?._id || item.category;
    result[id] ||= { id, name: item.category?.name || 'Khác', amount: 0 };
    result[id].amount += Number(item.amount);
    return result;
  }, {})).sort((a, b) => b.amount - a.amount);
  const lastDay = period === currentMonth() ? Number(localDate().slice(-2)) : new Date(year, month, 0).getDate();
  const trend = Array.from({ length: Math.ceil(lastDay / 7) }, (_, index) => {
    const day = Math.min((index + 1) * 7, lastDay);
    return { name: `Tuần ${index + 1}`, budget: limit, spent: transactions.filter((item) => Number(localDate(item.date).slice(-2)) <= day).reduce((sum, item) => sum + Number(item.amount), 0) };
  });
  const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  const changeMonth = (offset) => {
    const date = new Date(year, month - 1 + offset, 1);
    setPeriod(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  };
  const handleSubmit = async (event) => {
    event.preventDefault(); setSubmitting(true);
    try {
      if (form.id) await updateBudget(form.id, { amountLimit: Number(form.amountLimit) });
      else await saveBudget({ categoryId: form.categoryId || null, amountLimit: Number(form.amountLimit), month, year });
      toast.success('Đã lưu cấu hình ngân sách'); setForm(null);
    } catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    setSubmitting(true);
    try { await deleteBudget(removing._id); toast.success('Đã xóa ngân sách'); setRemoving(null); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setSubmitting(false); }
  };
  const displayMoney = (amount) => loading || error ? '—' : formatCurrency(amount);
  return <div className="manage-page budgets-page">
    <div className="manage-toolbar manage-toolbar-end"><button className="manage-primary" onClick={() => setForm({ categoryId: '', amountLimit: '' })}><LuPlus />Tạo ngân sách</button></div>
    <div className="summary-grid manage-budget-summary">
      <SummaryCard title="Ngân sách tổng" value={displayMoney(limit)} tone="green" icon={LuCoins} detail={overall ? `Hạn mức tổng tháng ${month}/${year}` : 'Tổng hạn mức các danh mục'} to="#budget-list" />
      <SummaryCard title="Đã chi" value={displayMoney(spent)} tone="rose" icon={LuWallet} detail={limit > 0 ? `Đã dùng ${Math.round(spent / limit * 100)}% ngân sách` : 'Chưa thiết lập ngân sách'} series={trend.map((item) => item.spent)} to="#budget-list" />
      <SummaryCard title="Còn lại" value={displayMoney(limit - spent)} tone="blue" icon={LuChartPie} detail={spent > limit ? 'Chi tiêu đã vượt hạn mức' : `Trong ngân sách tháng ${month}/${year}`} progress={limit > 0 ? (limit - spent) / limit * 100 : 0} to="#budget-list" />
      <SummaryCard title="Danh mục vượt mức" value={loading || error ? '—' : `${over} / ${categoryBudgets.length}`} tone="purple" icon={LuTriangleAlert} detail={over ? `Có ${over} danh mục chi tiêu vượt ngân sách` : 'Chưa có danh mục vượt ngân sách'} to="#budget-list" />
    </div>
    {error && <div className="manage-empty" role="alert">{getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div>}
    <div className="manage-budget-middle">
      <section className="manage-panel" id="budget-list"><div className="manage-panel-heading"><h2>Ngân sách tháng {month}/{year}</h2><div className="manage-month-picker"><button className="manage-icon-button" aria-label="Tháng trước" onClick={() => changeMonth(-1)}><LuChevronLeft /></button><input type="month" aria-label="Tháng ngân sách" value={period} min="1900-01" max="2100-12" onChange={(event) => { if (/^\d{4}-\d{2}$/.test(event.target.value)) setPeriod(event.target.value); }} /><button className="manage-icon-button" aria-label="Tháng sau" onClick={() => changeMonth(1)}><LuChevronRight /></button></div></div>
        {loading ? <div className="manage-empty" role="status">Đang tải ngân sách...</div> : budgets.length ? <div className="manage-table-scroll" tabIndex={0} aria-label="Bảng ngân sách"><table className="manage-budget-table"><thead><tr><th>Danh mục</th><th>Ngân sách</th><th>Đã chi</th><th>Tiến độ</th><th>Còn lại</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead><tbody>{budgets.map((budget) => <BudgetProgressRow key={budget._id} budget={budget} onEdit={() => setForm({ id: budget._id, categoryId: budget.categoryId || '', amountLimit: String(budget.amountLimit) })} onDelete={() => setRemoving(budget)} />)}</tbody></table></div> : !error && <div className="manage-empty manage-chart-empty"><LuWallet size={38} /><strong>Chưa thiết lập ngân sách tháng này</strong><p>Đặt hạn mức tổng hoặc theo danh mục để kiểm soát chi tiêu.</p><button className="manage-primary" onClick={() => setForm({ categoryId: '', amountLimit: '' })}><LuPlus />Tạo ngân sách</button></div>}
      </section>
      <section className="manage-panel"><div className="manage-panel-heading"><h2>Cơ cấu sử dụng ngân sách</h2><span className="manage-period">{month}/{year}</span></div>{loading || error ? <div className="manage-empty">{loading ? 'Đang tải...' : 'Chưa tải được dữ liệu'}</div> : <BudgetDonut data={distribution} total={distribution.reduce((sum, item) => sum + item.amount, 0)} />}</section>
    </div>
    <div className="manage-budget-bottom">
      <section className="manage-panel"><div className="manage-panel-heading"><h2>Chi tiêu so với ngân sách</h2></div><BudgetComparison budgets={categoryBudgets.length ? categoryBudgets : budgets} /></section>
      <section className="manage-panel"><div className="manage-panel-heading"><h2>Xu hướng chi tiêu theo ngân sách</h2></div><BudgetTrend data={trend} hasTransactions={transactions.length > 0} /></section>
      <section className="manage-panel"><div className="manage-panel-heading"><h2>Giao dịch gần đây về ngân sách</h2><Link to={`/transactions?type=expense&month=${period}`}>Xem tất cả</Link></div>{recent.length ? recent.map((item) => {
        const budget = categoryBudgets.find((row) => row.categoryId === (item.category?.id || item.category?._id)) || overall;
        const ratio = budget ? budget.totalSpent / budget.amountLimit : 0;
        return <Link className="manage-recent" to={`/transactions?type=expense&month=${period}&category=${item.category?.id || item.category?._id || ''}`} key={item.id || item._id}><CategoryIcon name={item.category?.name} /><div><strong>{item.note || item.category?.name}</strong><small>{formatDate(item.date)}</small></div><b className="manage-expense">− {formatCurrency(item.amount)}</b><span className={`manage-status ${ratio > 1 ? 'over' : ratio >= 0.8 ? 'near' : 'normal'}`}>{ratio > 1 ? 'Vượt mức' : ratio >= 0.8 ? 'Gần vượt' : 'Trong ngân sách'}</span></Link>;
      }) : <div className="manage-empty manage-chart-empty">Chưa có giao dịch thuộc ngân sách trong tháng này.</div>}</section>
    </div>
    <Modal isOpen={Boolean(form)} onClose={() => !submitting && setForm(null)} title={`Thiết lập ngân sách tháng ${month}/${year}`}>
      {form && <form className="manage-form" onSubmit={handleSubmit}><label htmlFor="budget-category">Loại hạn mức<select id="budget-category" disabled={Boolean(form.id)} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Hạn mức tổng (toàn bộ chi tiêu)</option>{(data?.categories || []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label htmlFor="budget-limit">Hạn mức số tiền tối đa (VNĐ)<input id="budget-limit" type="number" min="1000" required value={form.amountLimit} onChange={(event) => setForm({ ...form, amountLimit: event.target.value })} placeholder="Nhập hạn mức ngân sách" autoFocus /></label><p className="manage-muted">Lưu lại cùng danh mục và tháng sẽ cập nhật hạn mức hiện có.</p><div className="manage-form-actions"><button type="button" className="manage-secondary" disabled={submitting} onClick={() => setForm(null)}>Hủy</button><button className="manage-primary" type="submit" disabled={submitting}><LuSave />{submitting ? 'Đang lưu...' : 'Lưu cấu hình'}</button></div></form>}
    </Modal>
    <Modal isOpen={Boolean(removing)} onClose={() => !submitting && setRemoving(null)} title="Xóa ngân sách">
      <p>Bạn có chắc muốn xóa ngân sách {removing?.categoryName}? Các giao dịch sẽ được giữ nguyên.</p>
      <div className="manage-form-actions"><button className="manage-secondary" disabled={submitting} onClick={() => setRemoving(null)}>Hủy</button><button className="manage-primary" disabled={submitting} onClick={handleDelete}>{submitting ? 'Đang xóa...' : 'Xóa ngân sách'}</button></div>
    </Modal>
  </div>;
}
