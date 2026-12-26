import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LuPlus, LuArrowUp, LuArrowDown, LuSearch } from 'react-icons/lu';
import toast from 'react-hot-toast';
import * as categoryApi from '../api/categoryApi';
import { getTransactions } from '../api/transactionApi';
import { useFinanceQuery } from '../hooks/useFinanceQuery';
import Modal from '../components/Modal';
import CategoryCard from '../components/management/CategoryCard';
import CategoryStatistics from '../components/management/CategoryStatistics';
import { currentMonth, periodParams } from '../utils/finance';
import { getErrorMessage } from '../utils/format';
import '../styles/management.css';

const emptyForm = { name: '', type: 'expense' };

export default function CategoriesPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '';
  const [filter, setFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const month = currentMonth();
  const request = useCallback(async () => {
    const [categories, transactions] = await Promise.all([categoryApi.getCategories(), getTransactions(periodParams(month))]);
    return { categories: categories.data.data.categories, transactions: transactions.data.data.transactions };
  }, [month]);
  const { data, loading, error, refresh } = useFinanceQuery(request);
  const categories = data?.categories || [];
  const amounts = (data?.transactions || []).reduce((result, item) => {
    const id = item.category?.id || item.category?._id || item.category;
    result[id] = (result[id] || 0) + Number(item.amount);
    return result;
  }, {});
  const openCreate = () => { setEditing(null); setForm({ ...emptyForm, type: filter || 'expense' }); setModalOpen(true); };
  const openEdit = (category) => { setEditing(category); setForm({ name: category.name, type: category.type }); setModalOpen(true); };
  const handleSubmit = async (event) => {
    event.preventDefault(); setSubmitting(true);
    try {
      if (editing) await categoryApi.updateCategory(editing.id, form);
      else await categoryApi.createCategory(form);
      toast.success(editing ? 'Cập nhật danh mục thành công' : 'Tạo danh mục thành công');
      setModalOpen(false);
    } catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (category) => {
    if (!window.confirm(`Bạn có chắc muốn xóa danh mục “${category.name}”?`)) return;
    setDeleting(category.id);
    try { await categoryApi.deleteCategory(category.id); toast.success('Đã xóa danh mục'); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setDeleting(null); }
  };
  return <div className="manage-page categories-page">
    <div className="manage-toolbar"><div className="manage-type-pills" aria-label="Lọc loại danh mục">{['income', 'expense'].map((type) => <button key={type} className={`${type}${filter === type ? ' active' : ''}`} aria-pressed={filter === type} onClick={() => setFilter(filter === type ? '' : type)}>{type === 'income' ? <LuArrowUp /> : <LuArrowDown />}{type === 'income' ? 'Thu nhập' : 'Chi tiêu'}</button>)}</div><button className="manage-primary manage-add-category" onClick={openCreate}><LuPlus />Thêm danh mục</button></div>
    <div className="manage-mobile-search"><LuSearch /><input aria-label="Lọc tên danh mục" placeholder="Tìm kiếm danh mục..." value={query} onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {})} /></div>
    {(query || filter) && <div className="manage-search-result"><span>{query ? `Kết quả cho “${query}”` : `Đang lọc ${filter === 'income' ? 'thu nhập' : 'chi tiêu'}`}</span><button onClick={() => { setParams({}); setFilter(''); }}>Hiện tất cả</button></div>}
    {error ? <div className="manage-empty" role="alert">{getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div> : loading ? <div className="manage-empty" role="status">Đang tải danh mục...</div> : <div className="manage-categories-layout"><div className="manage-category-sections">
      {['income', 'expense'].filter((type) => !filter || filter === type).map((type) => {
        const visible = categories.filter((category) => category.type === type && category.name.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')));
        return <section className="manage-panel" key={type}><div className="manage-panel-heading"><div><h2>Danh mục {type === 'income' ? 'thu nhập' : 'chi tiêu'}</h2><p>{type === 'income' ? 'Các nguồn thu nhập của bạn' : 'Các khoản chi tiêu theo danh mục'}</p></div></div><div className="manage-category-grid">{visible.map((category) => <CategoryCard key={category.id} category={category} amount={amounts[category.id] || 0} onEdit={() => openEdit(category)} onDelete={() => handleDelete(category)} deleting={deleting === category.id} />)}</div>{!visible.length && <div className="manage-empty">{query ? 'Không tìm thấy danh mục phù hợp.' : 'Chưa có danh mục. Thêm danh mục để bắt đầu quản lý thu chi.'}</div>}</section>;
      })}
    </div><CategoryStatistics categories={categories} amounts={amounts} month={month} /></div>}
    <Modal isOpen={modalOpen} onClose={() => !submitting && setModalOpen(false)} title={editing ? 'Sửa danh mục' : 'Thêm danh mục'}><form onSubmit={handleSubmit} className="manage-form">
      <label htmlFor="category-name">Tên danh mục<input id="category-name" name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required autoFocus /></label>
      <label htmlFor="category-type">Loại<select id="category-type" name="type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}><option value="income">Thu nhập</option><option value="expense">Chi tiêu</option></select></label>
      {editing && <p className="manage-muted">Không thể đổi loại danh mục khi đã có giao dịch liên kết.</p>}
      <div className="manage-form-actions"><button type="button" className="manage-secondary" disabled={submitting} onClick={() => setModalOpen(false)}>Hủy</button><button type="submit" className="manage-primary" disabled={submitting}>{submitting ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Tạo mới'}</button></div>
    </form></Modal>
  </div>;
}
