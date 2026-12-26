import { LuUtensils, LuShoppingCart, LuCar, LuBanknote, LuHeart, LuGamepad2, LuPlane, LuReceipt } from 'react-icons/lu';
export default function TransactionIcon({ category = '', type }) {
  const name = category.toLocaleLowerCase('vi');
  const [Icon, color] = type === 'income' ? [LuBanknote, 'green'] : /ăn|uống/.test(name) ? [LuUtensils, 'rose'] : /mua|sắm/.test(name) ? [LuShoppingCart, 'amber'] : /chuyển|xe/.test(name) ? [LuCar, 'blue'] : /khỏe|thuốc/.test(name) ? [LuHeart, 'rose'] : /giải trí/.test(name) ? [LuGamepad2, 'purple'] : /du lịch/.test(name) ? [LuPlane, 'blue'] : [LuReceipt, 'green'];
  return <span className={`tx-icon tone-${color}`}><Icon size={20} /></span>;
}
