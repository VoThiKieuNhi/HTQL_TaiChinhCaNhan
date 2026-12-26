import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LuPlus, LuSearch, LuDownload, LuPencil, LuTrash2, LuEllipsis, LuChevronLeft, LuChevronRight, LuReceiptText, LuCoins, LuWallet, LuPiggyBank } from 'react-icons/lu';
import toast from 'react-hot-toast';
import * as transactionApi from '../api/transactionApi';
import * as categoryApi from '../api/categoryApi';
import { useFinanceQuery } from '../hooks/useFinanceQuery';
import { useSettings } from '../hooks/useSettings';
import SummaryCard from '../components/dashboard/SummaryCard';
import TransactionForm from '../components/transactions/TransactionForm';
import ReceiptScanner from '../components/transactions/ReceiptScanner';
import TransactionIcon from '../components/transactions/TransactionIcon';
import TransactionInsights from '../components/transactions/TransactionInsights';
import Modal from '../components/Modal';
import Button from '../components/Button';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/format';
import { currentMonth, localDate, periodParams, transactionTotals } from '../utils/finance';
import { exportRevenueToExcel } from '../utils/exportExcel';
import '../styles/transactions.css';
import '../styles/income.css';
import '../styles/expenses.css';
import '../styles/history.css';
import HistoryFilters from '../components/transactions/HistoryFilters';
import ExpenseOverview from '../components/transactions/ExpenseOverview';
import ExpenseCharts from '../components/transactions/ExpenseCharts';
import IncomeOverview from '../components/transactions/IncomeOverview';
import IncomeCharts from '../components/transactions/IncomeCharts';

export default function TransactionsPage({ mode = 'all' }) {
  const fixedType = ['income', 'expense'].includes(mode) ? mode : '';
  const isHistory = mode === 'history';
  const isIncome = mode === 'income';
  const isExpense = mode === 'expense';
  const isFocused = isIncome || isExpense;
  const [incomeFiltersOpen, setIncomeFiltersOpen] = useState(false);
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const type = fixedType || (['income', 'expense'].includes(params.get('type')) ? params.get('type') : '');
  const query = params.get('q') || '';
  const categoryId = params.get('category') || '';
  const month = params.has('month') ? params.get('month') : isHistory || params.get('view') === 'history' || query ? '' : currentMonth();
  const start = params.get('start') || '';
  const end = params.get('end') || '';
  const sort = params.get('sort') || 'newest';
  const rangeInvalid = Boolean(start && end && start > end);
  const [page, setPage] = useState(1);
  const [customPageSize, setPageSize] = useState(null);
  const pageSize = customPageSize ?? settings.pageSize;
  const [form, setForm] = useState(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selected, setSelected] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const filter = (changes) => {
    setPage(1); setSelected([]);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(changes).forEach(([key, value]) => value === null ? next.delete(key) : next.set(key, value));
      return next;
    });
  };
  const reset = () => { setParams({ month: isHistory ? '' : currentMonth() }); setPage(1); setSelected([]); };
  const request = useCallback(async () => {
    const [tx, categories] = await Promise.all([
      rangeInvalid ? Promise.resolve({ data: { data: { transactions: [] } } }) : transactionApi.getTransactions({ ...periodParams(month, start, end), ...(type ? { type } : {}), ...(categoryId ? { category: categoryId } : {}) }),
      categoryApi.getCategories(),
    ]);
    return { transactions: tx.data.data.transactions, categories: categories.data.data.categories };
  }, [month, start, end, type, categoryId, rangeInvalid]);
  const { data, loading, error, refresh } = useFinanceQuery(request);
  const categories = data?.categories || [];
  const filtered = (data?.transactions || []).filter((tx) => `${tx.note} ${tx.category?.name || ''}`.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));
  filtered.sort((a, b) => sort === 'oldest' ? new Date(a.date) - new Date(b.date) : sort === 'amount-desc' ? b.amount - a.amount : sort === 'amount-asc' ? a.amount - b.amount : new Date(b.date) - new Date(a.date));
  const total = transactionTotals(filtered);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const rowId = (row) => row.id || row._id;
  const availableCategories = categories.filter((category) => !type || category.type === type);
  const addLabel = fixedType === 'income' ? 'Thêm khoản thu' : fixedType === 'expense' ? 'Thêm khoản chi' : 'Thêm giao dịch';
  const scopeLabel = month ? `Tháng ${month.split('-').reverse().join('/')}` : start || end ? 'Trong khoảng ngày đã chọn' : 'Tất cả thời gian';
  const remove = async (transaction) => {
    if (!window.confirm(`Xóa giao dịch “${transaction.note || transaction.category?.name || 'không tên'}” — ${formatCurrency(transaction.amount)}?`)) return;
    setDeleting(rowId(transaction));
    try { await transactionApi.deleteTransaction(rowId(transaction)); toast.success('Đã xóa giao dịch'); setSelected((ids) => ids.filter((id) => id !== rowId(transaction))); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setDeleting(null); }
  };
  const showDetail = async (transaction) => {
    if (detailLoading) return;
    setDetailLoading(true);
    try { const response = await transactionApi.getTransaction(rowId(transaction)); setDetail(response.data.data.transaction); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setDetailLoading(false); }
  };
  const exportRows = () => {
    try { exportRevenueToExcel(selected.length ? filtered.filter((row) => selected.includes(rowId(row))) : filtered); toast.success('Đã xuất Excel'); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
  };
  const typeSelect = <select aria-label="Loại giao dịch" value={type} disabled={Boolean(fixedType)} onChange={(event) => filter({ type: event.target.value, category: null })}><option value="">Tất cả loại giao dịch</option><option value="income">Thu nhập</option><option value="expense">Chi tiêu</option></select>;
  const monthControl = <label className="tx-month-control"><span>Tháng</span><input aria-label="Tháng giao dịch" type="month" value={month} onChange={(event) => filter({ month: event.target.value, start: null, end: null })} /></label>;

  return <div className={`transaction-page${isIncome ? ' income-page' : isExpense ? ' expense-page' : isHistory ? ' history-page' : ''}`}>
    {isIncome && <IncomeOverview />}{isExpense && <ExpenseOverview />}
    {isHistory && <HistoryFilters {...{query, type, categoryId, start, end, sort, month, filter, reset, availableCategories, exportRows, scopeLabel, selected, rangeInvalid}} disabled={loading || Boolean(error) || !filtered.length} />}
    {!isHistory && <div className="tx-toolbar">
      {monthControl}{isFocused ? <div className={`tx-search ${isIncome ? 'income-search' : 'expense-search'}`}><LuSearch /><input aria-label={isIncome ? 'Tìm khoản thu' : 'Tìm khoản chi'} placeholder={isIncome ? 'Tìm khoản thu, nguồn thu...' : 'Tìm khoản chi, danh mục...'} value={query} onChange={(event) => filter({ q: event.target.value, month })} /></div> : typeSelect}
      <select aria-label="Lọc danh mục" value={categoryId} onChange={(event) => filter({ category: event.target.value })}><option value="">Tất cả danh mục</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
      <button className="tx-secondary" onClick={() => filter({ month: '', start: null, end: null })}>Tất cả thời gian</button>
      {!isFocused && <button className="tx-secondary" onClick={() => setScanningReceipt(true)}>Quét hóa đơn</button>}
      <button className="tx-primary" onClick={() => setForm({ transaction: null })}><LuPlus size={21} />{addLabel}</button>
    </div>}
    {!isFocused && !isHistory && <div className="summary-grid tx-summary">
      <SummaryCard title="Tổng giao dịch" value={loading || error ? '—' : String(total.count)} icon={LuReceiptText} tone="blue" detail={scopeLabel} to="#transaction-list" />
      <SummaryCard title="Thu nhập" value={loading || error ? '—' : formatCurrency(total.income)} icon={LuCoins} tone="green" detail={scopeLabel} to="#transaction-list" />
      <SummaryCard title="Chi tiêu" value={loading || error ? '—' : formatCurrency(total.expense)} icon={LuWallet} tone="rose" detail={scopeLabel} to="#transaction-list" />
      <SummaryCard title="Số dư thu − chi" value={loading || error ? '—' : formatCurrency(total.income - total.expense)} icon={LuPiggyBank} tone="purple" detail={scopeLabel} to="#transaction-list" />
    </div>}
    {isFocused && <>{isIncome ? <IncomeCharts transactions={filtered} loading={loading} error={error} scopeLabel={scopeLabel} /> : <ExpenseCharts transactions={filtered} loading={loading} error={error} scopeLabel={scopeLabel} />}<div className={isIncome ? 'income-list-heading' : 'expense-list-heading'}><span>{scopeLabel}</span><button className="tx-secondary" aria-expanded={incomeFiltersOpen} onClick={() => setIncomeFiltersOpen(!incomeFiltersOpen)}>{incomeFiltersOpen ? 'Ẩn bộ lọc nâng cao' : 'Bộ lọc nâng cao'}</button></div></>}
    <div className="tx-content">
      {(!isHistory && (!isFocused || incomeFiltersOpen)) && <aside className="dashboard-panel tx-filters" aria-label="Bộ lọc giao dịch">
        <div className="panel-heading"><h2>Bộ lọc giao dịch</h2><button onClick={reset}>Đặt lại</button></div>
        <label className="tx-field">Từ khóa<div className="tx-search"><LuSearch /><input aria-label="Tìm mô tả, ghi chú" placeholder="Tìm mô tả, ghi chú..." value={query} onChange={(event) => filter({ q: event.target.value, month })} /></div></label>
        <div className="tx-field">Thời gian{monthControl}<button className="tx-text-button" onClick={() => filter({ month: '' })}>Chọn khoảng ngày / tất cả</button></div>
        <label className="tx-field">Từ ngày<input type="date" aria-label="Từ ngày" value={start} onChange={(event) => filter({ start: event.target.value, month: '' })} /></label>
        <label className="tx-field">Đến ngày<input type="date" aria-label="Đến ngày" value={end} min={start || undefined} onChange={(event) => filter({ end: event.target.value, month: '' })} /></label>
        {rangeInvalid && <p role="alert" className="expense-amount">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p>}
        <fieldset className="tx-field"><legend>Loại giao dịch</legend>{[['', 'Tất cả'], ['income', 'Thu nhập'], ['expense', 'Chi tiêu']].map(([value, label]) => <label className="tx-option" key={value}><input type="radio" name="type-filter" checked={type === value} disabled={Boolean(fixedType)} onChange={() => filter({ type: value, category: null })} /><span>{label}</span></label>)}</fieldset>
        <fieldset className="tx-field"><legend>Danh mục</legend><label className="tx-option"><input type="radio" name="category-filter" checked={!categoryId} onChange={() => filter({ category: '' })} />Tất cả</label><div className="tx-category-options">{availableCategories.map((category) => <label className="tx-option" key={category.id}><input type="radio" name="category-filter" checked={categoryId === category.id} onChange={() => filter({ category: category.id })} /><TransactionIcon category={category.name} type={category.type} /><span>{category.name}</span></label>)}</div>{!loading && !availableCategories.length && <Link to="/categories" className="tx-text-button">Tạo danh mục</Link>}</fieldset>
      </aside>}
      <section className="dashboard-panel tx-list-panel" id="transaction-list">
        <div className="panel-heading"><h2>{isHistory ? 'Lịch sử giao dịch' : isIncome ? 'Danh sách khoản thu' : isExpense ? 'Danh sách chi tiêu' : 'Danh sách giao dịch'} <small>({filtered.length} giao dịch)</small></h2>{!isHistory && <div className="tx-list-tools"><button aria-label="Xuất Excel" className="tx-secondary" onClick={exportRows} disabled={loading || !filtered.length}><LuDownload />{selected.length ? `Xuất ${selected.length} mục` : 'Excel'}</button><select aria-label="Sắp xếp giao dịch" value={sort} onChange={(event) => filter({ sort: event.target.value })}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option><option value="amount-desc">Số tiền giảm dần</option><option value="amount-asc">Số tiền tăng dần</option></select></div>}</div>
        {error ? <div className="dashboard-error" role="alert">{getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div> : loading ? <div className="dashboard-empty" role="status">Đang tải giao dịch...</div> : !filtered.length ? <div className="dashboard-empty"><LuReceiptText size={40} /><strong>{rangeInvalid ? 'Khoảng ngày không hợp lệ' : isHistory ? 'Chưa có giao dịch phù hợp với bộ lọc.' : 'Chưa có giao dịch phù hợp'}</strong><p>{isHistory ? 'Thử thay đổi từ khóa hoặc khoảng thời gian.' : 'Thay đổi bộ lọc hoặc thêm giao dịch đầu tiên.'}</p>{isHistory ? <button className="tx-secondary" onClick={reset}>Đặt lại bộ lọc</button> : <button className="tx-primary" onClick={() => setForm({ transaction: null })}>{addLabel}</button>}</div> : <>
          <div className="tx-table-scroll"><table className="tx-table"><thead><tr><th><input type="checkbox" aria-label="Chọn tất cả giao dịch trên trang" checked={rows.length > 0 && rows.every((row) => selected.includes(rowId(row)))} onChange={(event) => setSelected(event.target.checked ? [...new Set([...selected, ...rows.map(rowId)])] : selected.filter((id) => !rows.some((row) => rowId(row) === id)))} /></th><th>Danh mục</th><th>{isHistory ? 'Nội dung' : 'Mô tả'}</th><th>Loại</th><th>{isHistory ? 'Số tiền' : <button onClick={() => filter({ sort: sort === 'amount-desc' ? 'amount-asc' : 'amount-desc' })}>Số tiền ↕</button>}</th><th>Ngày</th><th>{isHistory ? 'Ghi chú' : 'Trạng thái'}</th><th>{isHistory ? 'Thao tác' : 'Hành động'}</th></tr></thead>
          <tbody>{rows.map((transaction, index) => {
            const day = localDate(transaction.date);
            const grouped = isHistory && (!index || localDate(rows[index - 1].date) !== day);
            return <TransactionRows history={isHistory} key={rowId(transaction)} transaction={transaction} group={grouped ? formatDate(transaction.date) : null} checked={selected.includes(rowId(transaction))} onSelect={(checked) => setSelected((ids) => checked ? [...ids, rowId(transaction)] : ids.filter((id) => id !== rowId(transaction)))} onEdit={() => setForm({ transaction })} onDelete={() => remove(transaction)} onDetail={() => showDetail(transaction)} busy={deleting === rowId(transaction) || detailLoading} />;
          })}</tbody></table></div>
          <div className="tx-pagination"><label>Hiển thị <select aria-label="Số giao dịch mỗi trang" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={5}>5 giao dịch/trang</option><option value={10}>10 giao dịch/trang</option><option value={20}>20 giao dịch/trang</option><option value={50}>50 giao dịch/trang</option></select></label><div><span>{safePage} / {totalPages}</span><button aria-label="Trang trước" disabled={safePage === 1} onClick={() => setPage(safePage - 1)}><LuChevronLeft /></button>{Array.from({ length: Math.min(totalPages, 5) }, (_, i) => Math.max(1, Math.min(safePage - 2, totalPages - 4)) + i).map((number) => <button className={safePage === number ? 'active' : ''} key={number} onClick={() => setPage(number)}>{number}</button>)}<button aria-label="Trang sau" disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}><LuChevronRight /></button></div></div>
        </>}
      </section>
    </div>
    {fixedType && !isFocused && !loading && !error && <TransactionInsights transactions={filtered} type={fixedType} />}
    {form && <TransactionForm transaction={form.transaction} type={fixedType} categories={categories} onClose={() => setForm(null)} />}
    {scanningReceipt && <ReceiptScanner categories={categories} onClose={() => setScanningReceipt(false)} />}
    {detail && <Modal isOpen onClose={() => setDetail(null)} title="Chi tiết giao dịch"><dl className="tx-detail"><dt>Danh mục</dt><dd>{detail.category?.name || 'Khác'}</dd><dt>Loại</dt><dd>{detail.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}</dd><dt>Số tiền</dt><dd>{formatCurrency(detail.amount)}</dd><dt>Ngày</dt><dd>{formatDate(detail.date)}</dd><dt>Ghi chú</dt><dd>{detail.note || 'Không có ghi chú'}</dd></dl><Button onClick={() => { setForm({ transaction: detail }); setDetail(null); }}>Sửa giao dịch</Button></Modal>}
  </div>;
}

function TransactionRows({ history, transaction: tx, group, checked, onSelect, onEdit, onDelete, onDetail, busy }) {
  return <>{group && <tr className="tx-date-group"><td colSpan={8}>{group}</td></tr>}<tr>
    <td><input type="checkbox" aria-label={`Chọn ${tx.note || tx.category?.name}`} checked={checked} onChange={(event) => onSelect(event.target.checked)} /></td>
    <td><span className="tx-category"><TransactionIcon category={tx.category?.name} type={tx.type} /><span>{tx.category?.name || 'Khác'}</span></span></td>
    <td><button className="tx-description" onClick={onDetail} disabled={busy}>{tx.note || tx.category?.name || 'Giao dịch'}</button></td>
    <td><span className={`tx-badge ${tx.type}`}>{tx.type === 'income' ? 'Thu nhập' : 'Chi tiêu'}</span></td>
    <td className={tx.type === 'income' ? 'income-amount tx-amount' : 'expense-amount tx-amount'}>{tx.type === 'income' ? '+' : '−'}{formatCurrency(tx.amount)}</td>
    <td className="tx-date">{formatDate(tx.date)}</td><td>{history ? <span className="history-note">{tx.note || '—'}</span> : <span className="tx-recorded">Đã ghi nhận</span>}</td>
    <td><div className="tx-row-actions"><button aria-label={`Sửa ${tx.note || 'giao dịch'}`} onClick={onEdit} disabled={busy}><LuPencil /></button><button aria-label={`Xóa ${tx.note || 'giao dịch'}`} onClick={onDelete} disabled={busy} className="expense-amount"><LuTrash2 /></button><button aria-label="Xem chi tiết" onClick={onDetail} disabled={busy}><LuEllipsis /></button></div></td>
  </tr></>;
}



