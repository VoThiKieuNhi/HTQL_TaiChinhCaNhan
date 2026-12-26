import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import Modal from '../Modal';
import { FundingTimeline } from './GoalFunding';
import { goalMetrics, goalLabels, contributionMonths } from '../../utils/goals';
import { formatCurrency } from '../../utils/format';
import { localDate } from '../../utils/finance';

const dateLabel = value => value ? localDate(value).split('-').reverse().join('/') : 'Chưa có';
export default function GoalDetail({ goal, onClose }) {
  const [updated, setUpdated] = useState(null);
  const current = updated || goal;
  const metrics = goalMetrics(current);
  const chart = contributionMonths(current.fundingHistory);
  return <Modal isOpen title="Chi tiết mục tiêu" size="lg" onClose={onClose}><div className="goal-detail">
    <h2>{current.name}</h2><p>{current.description || 'Chưa có mô tả.'}</p>
    <span className={'goal-status ' + metrics.status}>{goalLabels[metrics.status]}</span>
    <div className={'goal-detail-progress goal-' + metrics.status}><div className="progress-track" role="progressbar" aria-label="Tiến độ mục tiêu" aria-valuemin={0} aria-valuemax={100} aria-valuenow={metrics.progress}><span style={{ width: `${metrics.progress}%` }} /></div></div>
    <dl><dt>Số tiền mục tiêu</dt><dd>{formatCurrency(current.targetAmount)}</dd><dt>Đã tiết kiệm</dt><dd>{formatCurrency(current.currentAmount)}</dd><dt>Còn thiếu</dt><dd>{formatCurrency(metrics.remaining)}</dd><dt>Tiến độ</dt><dd>{Math.round(metrics.progress * 10) / 10}%</dd><dt>Hạn hoàn thành</dt><dd>{dateLabel(current.deadline)}</dd><dt>Ngày tạo</dt><dd>{dateLabel(current.createdAt)}</dd></dl>
    <p>{metrics.remaining === 0 ? 'Bạn đã đạt mục tiêu.' : metrics.monthly !== null ? `Bạn cần tiết kiệm khoảng ${formatCurrency(metrics.monthly)}/tháng để đạt mục tiêu đúng hạn.` : metrics.status === 'overdue' ? 'Mục tiêu đã quá hạn.' : 'Chưa có hạn hoàn thành để tính mức tiết kiệm.'}</p>
    {metrics.months !== null && metrics.remaining > 0 && <small>Ước tính theo {metrics.months} tháng còn lại, làm tròn lên; dưới một tháng tính là một tháng.</small>}
    <h3>Tiến độ đóng góp</h3><p>Tổng tiền đóng góp theo tháng</p>
    {chart.length ? <div className="goal-contribution-chart" role="img" aria-label="Biểu đồ tổng tiền đóng góp theo tháng"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef7" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis width={65} tick={{ fontSize: 11 }} tickFormatter={value => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)} /><Tooltip formatter={value => [formatCurrency(value), 'Đóng góp']} contentStyle={{ borderRadius: 12, borderColor: '#e5edf8' }} /><Bar dataKey="amount" fill="#91b3f8" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p>Chưa có dữ liệu đóng góp để vẽ biểu đồ.</p>}
    <h3>Lịch sử đóng góp</h3><FundingTimeline goal={current} onUpdated={setUpdated} />
  </div></Modal>;
}
