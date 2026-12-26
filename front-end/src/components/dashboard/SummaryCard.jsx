import { Link } from 'react-router-dom';
import { LuChevronRight } from 'react-icons/lu';

export default function SummaryCard({ title, value, icon: Icon, tone, detail, series = [], to, progress = 0, featured = false }) {
  const min = Math.min(0, ...series);
  const range = Math.max(...series, 0) - min || 1;
  const points = series.map((v, i) => `${i * 140 / Math.max(series.length - 1, 1)},${34 - (v - min) / range * 28}`).join(' ');
  return <Link className={`summary-card tone-${tone}${featured ? ' is-featured' : ''}`} to={to}>
    {featured && <i className="summary-guilloche" aria-hidden="true" />}
    <div className="summary-top"><span className="summary-icon"><Icon size={31} /></span><div className="summary-copy"><p>{title}</p><strong>{value}</strong><small>{detail}</small></div><LuChevronRight className="summary-arrow" size={20} /></div>
    {series.some((v) => v !== 0) ? <svg className="summary-spark" viewBox="0 0 144 40" aria-hidden="true"><polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg> : <div className="summary-track"><span style={{ width: `${Math.max(0, Math.min(progress, 100))}%` }} /></div>}
  </Link>;
}
