import { LuPencil, LuTrash2, LuTriangleAlert } from 'react-icons/lu';
import CategoryIcon from './CategoryIcon';
import { categoryVisual } from './categoryVisual';
import { formatCurrency } from '../../utils/format';

export default function BudgetProgressRow({ budget, onEdit, onDelete }) {
  const percent = budget.amountLimit > 0 ? budget.totalSpent / budget.amountLimit * 100 : 0;
  const status = percent > 100 ? 'over' : percent >= 80 ? 'near' : 'normal';
  const remaining = budget.amountLimit - budget.totalSpent;
  return <tr>
    <td><span className="manage-budget-category"><CategoryIcon name={budget.categoryName} /><strong>{budget.categoryName}</strong></span></td>
    <td>{formatCurrency(budget.amountLimit)}</td><td>{formatCurrency(budget.totalSpent)}</td>
    <td><div className="manage-budget-progress"><div className="manage-progress" role="progressbar" aria-label={`Đã dùng ngân sách ${budget.categoryName}`} aria-valuenow={Math.round(Math.min(percent, 100))} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(percent)}%`}><span style={{ width: `${Math.min(percent, 100)}%`, background: status === 'over' ? '#ff5478' : categoryVisual(budget.categoryName).color }} /></div><span>{Math.round(percent)}%</span></div></td>
    <td className={remaining < 0 ? 'manage-expense' : ''}>{formatCurrency(remaining)}</td>
    <td><span className={`manage-status ${status}`}>{status !== 'normal' && <LuTriangleAlert />}{status === 'over' ? 'Vượt mức' : status === 'near' ? 'Gần vượt' : 'Bình thường'}</span></td>
    <td><button className="manage-icon-button" title="Chỉnh hạn mức" aria-label={`Chỉnh hạn mức ${budget.categoryName}`} onClick={onEdit}><LuPencil /></button><button className="manage-icon-button" title="Xóa ngân sách" aria-label={`Xóa ngân sách ${budget.categoryName}`} onClick={onDelete}><LuTrash2 /></button></td>
  </tr>;
}
