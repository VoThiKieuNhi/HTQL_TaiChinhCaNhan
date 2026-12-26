import { LuArrowUp, LuArrowDown, LuLightbulb } from 'react-icons/lu';
import CategoryIcon from './CategoryIcon';
import { categoryVisual } from './categoryVisual';
import { formatCurrency } from '../../utils/format';

export default function CategoryStatistics({ categories, amounts, month }) {
  const total = (type) => categories.filter((item) => item.type === type).reduce((sum, item) => sum + (amounts[item.id] || 0), 0);
  const expense = total('expense');
  const top = categories.filter((item) => item.type === 'expense' && amounts[item.id] > 0).sort((a, b) => amounts[b.id] - amounts[a.id]);
  return <aside className="manage-panel manage-category-stats">
    <div className="manage-panel-heading"><h2>Thống kê danh mục</h2><span className="manage-period">{month.split('-').reverse().join('/')}</span></div>
    <div className="manage-totals">{['income', 'expense'].map((type) => <div key={type} className={`manage-total ${type}`}>
      {type === 'income' ? <LuArrowUp /> : <LuArrowDown />}<p>Tổng {type === 'income' ? 'thu nhập' : 'chi tiêu'}</p><strong>{formatCurrency(total(type))}</strong><small>{categories.filter((item) => item.type === type).length} danh mục</small>
    </div>)}</div>
    <h3>Top chi tiêu theo danh mục</h3>
    <div className="manage-top-categories">{top.length ? top.map((category) => {
      const percent = amounts[category.id] / expense * 100;
      return <div className="manage-top-category" key={category.id}><CategoryIcon name={category.name} /><div><div className="manage-top-label"><strong>{category.name}</strong><span>{formatCurrency(amounts[category.id])}</span></div><div className="manage-progress"><span style={{ width: `${percent}%`, background: categoryVisual(category.name).color }} /></div></div><small>{Math.round(percent)}%</small></div>;
    }) : <div className="manage-empty">Chưa có chi tiêu trong tháng này.</div>}</div>
    <div className="manage-tip"><h4><LuLightbulb />Mẹo quản lý danh mục</h4><p>Sắp xếp danh mục hợp lý giúp bạn theo dõi chi tiêu chính xác và đạt được mục tiêu tài chính nhanh hơn.</p></div>
  </aside>;
}
