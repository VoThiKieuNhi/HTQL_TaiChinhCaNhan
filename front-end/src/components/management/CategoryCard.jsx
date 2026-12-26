import { LuPencil, LuTrash2 } from 'react-icons/lu';
import CategoryIcon from './CategoryIcon';
import { formatCurrency } from '../../utils/format';

export default function CategoryCard({ category, amount, onEdit, onDelete, deleting }) {
  return <article className="manage-category-card">
    <div className="manage-category-card-top"><CategoryIcon name={category.name} type={category.type} large /><div className="manage-card-actions">
      <button type="button" title="Sửa danh mục" aria-label={`Sửa ${category.name}`} onClick={onEdit}><LuPencil /></button>
      <button type="button" title="Xóa danh mục" aria-label={`Xóa ${category.name}`} onClick={onDelete} disabled={deleting} className="manage-danger"><LuTrash2 /></button>
    </div></div>
    <h3>{category.name}</h3><p title="Tổng số giao dịch của danh mục">{category.transactionCount || 0} giao dịch</p>
    <strong className={category.type === 'income' ? 'manage-income' : 'manage-expense'}>{category.type === 'income' && amount > 0 ? '+ ' : ''}{formatCurrency(amount)}</strong><p>trong tháng này</p>
  </article>;
}
