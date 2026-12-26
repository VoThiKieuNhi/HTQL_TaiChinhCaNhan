import { categoryVisual } from './categoryVisual';

export default function CategoryIcon({ name, type, large = false }) {
  const { Icon, color, background } = categoryVisual(name, type);
  return <span className={`manage-category-icon${large ? ' large' : ''}`} style={{ color, background }}><Icon aria-hidden="true" /></span>;
}
