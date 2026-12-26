import { LuDownload, LuSearch } from 'react-icons/lu';

export default function HistoryFilters({ query, type, categoryId, start, end, sort, month, filter, reset, availableCategories, exportRows, scopeLabel, selected, rangeInvalid, disabled }) {
  return <section className="dashboard-panel history-filters" aria-label="Bộ lọc lịch sử">
    <div className="panel-heading"><div><h2>Bộ lọc lịch sử</h2><p>Tìm kiếm và xem lại các giao dịch đã ghi nhận</p></div><button className="tx-primary" onClick={exportRows} disabled={disabled} title="Xuất giao dịch đang lọc hoặc các mục đã chọn"><LuDownload />Xuất Excel</button></div>
    <div className="history-filter-grid">
      <label className="tx-field">Tìm kiếm<div className="tx-search"><LuSearch /><input aria-label="Tìm lịch sử giao dịch" placeholder="Tìm ghi chú, danh mục..." value={query} onChange={event => filter({ q: event.target.value, month })} /></div></label>
      <label className="tx-field">Loại giao dịch<select aria-label="Loại giao dịch" value={type} onChange={event => filter({ type: event.target.value, category: null })}><option value="">Tất cả</option><option value="income">Thu nhập</option><option value="expense">Chi tiêu</option></select></label>
      <label className="tx-field">Danh mục<select aria-label="Lọc danh mục" value={categoryId} onChange={event => filter({ category: event.target.value })}><option value="">Tất cả danh mục</option>{availableCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="tx-field">Từ ngày<input type="date" aria-label="Từ ngày" value={start} onChange={event => filter({ start: event.target.value, month: '' })} /></label>
      <label className="tx-field">Đến ngày<input type="date" aria-label="Đến ngày" min={start || undefined} value={end} onChange={event => filter({ end: event.target.value, month: '' })} /></label>
      <label className="tx-field">Sắp xếp<select aria-label="Sắp xếp giao dịch" value={sort} onChange={event => filter({ sort: event.target.value })}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select></label>
    </div>
    <div className="history-filter-footer"><span>{scopeLabel}{selected.length ? ` · Đã chọn ${selected.length} giao dịch` : ''}</span><button className="tx-text-button" onClick={reset}>Đặt lại bộ lọc</button></div>
    {rangeInvalid && <p role="alert" className="expense-amount">Ngày kết thúc phải từ ngày bắt đầu trở đi.</p>}
  </section>;
}
