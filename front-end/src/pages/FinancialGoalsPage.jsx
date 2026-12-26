import { useCallback, useState } from 'react';
import { LuPlus, LuGoal, LuPencil, LuTrash2, LuCheck, LuPiggyBank, LuClock, LuCalendarDays, LuStar } from 'react-icons/lu';
import toast from 'react-hot-toast';
import * as goalApi from '../api/goalApi';
import { useFinanceQuery } from '../hooks/useFinanceQuery';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/format';
import { localDate } from '../utils/finance';
import { AddFundsForm, FundingHistory } from '../components/goals/GoalFunding';
import GoalDetail from '../components/goals/GoalDetail';
import { goalMetrics, goalLabels, sortGoals } from '../utils/goals';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Button from '../components/Button';
import '../styles/transactions.css';
import '../styles/goals.css';

const goalState = goal => goalMetrics(goal).status;
const labels = goalLabels;

export default function FinancialGoalsPage() {
  const request = useCallback(async () => (await goalApi.getGoals()).data.data.goals, []);
  const { data, error, loading, refresh } = useFinanceQuery(request);
  const goals = data || [];
  const [funding, setFunding] = useState(null);
  const [history, setHistory] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const [detail, setDetail] = useState(null);
  const [sort, setSort] = useState('newest');
  const [filter, setFilter] = useState('all');
  const completed = goals.filter(goal => goalState(goal) === 'completed').length;
  const visible = sortGoals(goals.filter(goal => filter === 'all' || (filter === 'active' ? ['active', 'soon'].includes(goalState(goal)) : goalState(goal) === filter)), sort);
  const remove = async (goal) => {
    if (!window.confirm('Xóa mục tiêu “' + goal.name + '”?')) return;
    setBusy(goal._id);
    try { await goalApi.deleteGoal(goal._id); toast.success('Đã xóa mục tiêu'); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setBusy(null); }
  };
  const togglePriority = async goal => {
    setBusy(goal._id);
    try { await goalApi.updateGoal(goal._id, { priority: !goal.priority }); }
    catch (failure) { toast.error(getErrorMessage(failure)); }
    finally { setBusy(null); }
  };
  const summaries = [
    ['Tổng số mục tiêu', goals.length, LuGoal, 'blue'],
    ['Đang thực hiện', goals.filter(goal => ['active','soon'].includes(goalState(goal))).length, LuClock, 'purple'],
    ['Đã hoàn thành', completed, LuCheck, 'green'],
    ['Tổng tiền đã tiết kiệm', formatCurrency(goals.reduce((sum, goal) => sum + Number(goal.currentAmount), 0)), LuPiggyBank, 'rose'],
  ];
  return <div className="finance-page goals-page">
    <div className="goals-toolbar"><p>Mỗi khoản tiết kiệm đưa bạn gần hơn tới mục tiêu.</p><button className="tx-primary" onClick={() => setEditing({})}><LuPlus />Thêm mục tiêu</button></div>
    <div className="goals-summary">{summaries.map(([title, value, Icon, tone]) => <section className={'dashboard-panel goals-stat ' + tone} key={title}><span className="goals-icon"><Icon size={26} /></span><div><p>{title}</p><strong>{loading || error ? '—' : value}</strong></div></section>)}</div>
    <div className="goals-list-heading"><div><h2>Mục tiêu của bạn</h2><p>Sắp đến hạn: trong 7 ngày tới · Số tiền được theo dõi riêng cho từng mục tiêu.</p></div><label>Lọc trạng thái<select aria-label="Lọc trạng thái mục tiêu" value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Tất cả</option><option value="active">Đang thực hiện</option><option value="soon">Sắp đến hạn</option><option value="completed">Hoàn thành</option><option value="overdue">Quá hạn</option></select></label><label>Sắp xếp<select aria-label="Sắp xếp mục tiêu" value={sort} onChange={event => setSort(event.target.value)}><option value="deadline">Gần đến hạn nhất</option><option value="high">Tiến độ cao nhất</option><option value="low">Tiến độ thấp nhất</option><option value="remaining">Còn thiếu nhiều nhất</option><option value="newest">Mới tạo</option></select></label><small>Mục tiêu ưu tiên luôn hiển thị trước.</small></div>
    {error ? <div className="dashboard-panel dashboard-error" role="alert">{getErrorMessage(error)} <button onClick={refresh}>Thử lại</button></div> : loading ? <div className="dashboard-panel dashboard-empty" role="status">Đang tải mục tiêu...</div> : !goals.length ? <div className="dashboard-panel dashboard-empty"><span className="goals-icon"><LuGoal size={36} /></span><strong>Bạn chưa có mục tiêu tài chính nào.</strong><p>Bắt đầu với một kế hoạch tiết kiệm cho điều bạn mong muốn.</p><button className="tx-primary" onClick={() => setEditing({})}>Tạo mục tiêu đầu tiên</button></div> : !visible.length ? <div className="dashboard-panel dashboard-empty"><strong>Không có mục tiêu phù hợp với bộ lọc.</strong><button className="tx-secondary" onClick={() => setFilter('all')}>Xem tất cả mục tiêu</button></div> : <div className="goal-grid">{visible.map(goal => {
      const metrics = goalMetrics(goal);
      const percent = Math.round(metrics.progress * 10) / 10, status = metrics.status;
      return <section className={'dashboard-panel goal-card goal-' + status} key={goal._id}>
        <div className="goal-card-top"><span className="goals-icon">{status === 'completed' ? <LuCheck size={28} /> : <LuGoal size={28} />}</span><span className={'goal-status ' + status}>{labels[status]}</span></div>
        <button className="goal-priority" aria-label={'Ưu tiên ' + goal.name} aria-pressed={Boolean(goal.priority)} disabled={busy === goal._id} onClick={() => togglePriority(goal)}><LuStar fill={goal.priority ? 'currentColor' : 'none'} />{goal.priority ? 'Đã ưu tiên' : 'Ưu tiên'}</button><h2>{goal.name}</h2><p className="goal-description">{goal.description || 'Chưa có mô tả cho mục tiêu này.'}</p>
        <div className="goal-amounts"><strong>{formatCurrency(goal.currentAmount)}</strong><span>/ {formatCurrency(goal.targetAmount)}</span></div>
        <div className="goal-progress-label"><span>Tiến độ tiết kiệm</span><strong>{percent}%</strong></div>
        <div className="progress-track" role="progressbar" aria-label={goal.name} aria-valuenow={Math.min(percent, 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: Math.min(percent, 100) + '%' }} /></div>
        <div className="goal-deadline"><LuCalendarDays /><span>{goal.deadline ? 'Hạn: ' + formatDate(goal.deadline) : 'Chưa đặt hạn hoàn thành'}</span></div>
        <p className="goal-remaining">{status === 'completed' ? 'Bạn đã đạt mục tiêu tiết kiệm!' : 'Còn cần: ' + formatCurrency(Math.max(0, goal.targetAmount - goal.currentAmount))}</p>
        <p className="goal-monthly">{metrics.remaining === 0 ? 'Mục tiêu đã hoàn thành.' : metrics.monthly !== null ? 'Bạn cần tiết kiệm khoảng ' + formatCurrency(metrics.monthly) + '/tháng để đạt mục tiêu đúng hạn.' : metrics.status === 'overdue' ? 'Mục tiêu đã quá hạn.' : 'Đặt hạn hoàn thành để ước tính tiết kiệm mỗi tháng.'}</p><footer><button className="tx-primary" disabled={busy === goal._id} onClick={() => setFunding(goal)} aria-label={'Thêm tiền ' + goal.name}><LuPlus />Thêm tiền</button><button className="tx-secondary" disabled={busy === goal._id} aria-label={'Sửa ' + goal.name} onClick={() => setEditing(goal)}><LuPencil />Sửa / cập nhật</button><button className="tx-secondary expense-amount" aria-label={'Xóa ' + goal.name} disabled={busy === goal._id} onClick={() => remove(goal)}><LuTrash2 />{busy === goal._id ? 'Đang xóa...' : 'Xóa'}</button><button className="tx-secondary" aria-label={'Chi tiết ' + goal.name} onClick={() => setDetail(goal)}>Xem chi tiết</button></footer><button className="goal-history-button" onClick={() => setHistory(goal)}>Xem lịch sử đóng góp</button>
      </section>;
    })}</div>}
    {detail && <GoalDetail goal={goals.find(goal => goal._id === detail._id) || detail} onClose={() => setDetail(null)} />}
    {funding && <AddFundsForm goal={funding} onClose={() => setFunding(null)} />}
    {history && <FundingHistory goal={goals.find(goal => goal._id === history._id) || history} onClose={() => setHistory(null)} />}
    {editing && <GoalForm goal={editing} onClose={() => setEditing(null)} />}
  </div>;
}

function GoalForm({ goal, onClose }) {
  const [form, setForm] = useState({ name: goal.name || '', description: goal.description || '', targetAmount: goal.targetAmount || '', currentAmount: goal.currentAmount || 0, deadline: goal.deadline ? localDate(goal.deadline) : '' });
  const [saving, setSaving] = useState(false);
  const change = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); if (saving) return;
    if (!form.name.trim() || !Number.isFinite(Number(form.targetAmount)) || Number(form.targetAmount) <= 0 || !Number.isFinite(Number(form.currentAmount)) || Number(form.currentAmount) < 0) { toast.error('Nhập tên và số tiền hợp lệ; tiền tiết kiệm không được âm.'); return; }
    if (form.deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(form.deadline) || Number.isNaN(Date.parse(form.deadline)) || new Date(form.deadline).toISOString().slice(0,10) !== form.deadline)) { toast.error('Hạn hoàn thành không hợp lệ'); return; }
    setSaving(true);
    try {
      const payload = { ...form, targetAmount: Number(form.targetAmount), currentAmount: Number(form.currentAmount), deadline: form.deadline ? `${form.deadline}T23:59:59+07:00` : null };
      const response = goal._id ? await goalApi.updateGoal(goal._id, payload) : await goalApi.createGoal(payload);
      if (!goal.completedAt && (goal.currentAmount || 0) < (goal.targetAmount || payload.targetAmount) && response.data.data.goal.currentAmount >= response.data.data.goal.targetAmount) toast.success('Chúc mừng! Bạn đã hoàn thành mục tiêu.');
      toast.success(goal._id ? 'Đã cập nhật mục tiêu' : 'Đã tạo mục tiêu'); onClose();
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setSaving(false); }
  };
  return <Modal isOpen onClose={() => { if (!saving) onClose(); }} title={goal._id ? 'Cập nhật mục tiêu' : 'Thêm mục tiêu'}><form onSubmit={submit} className="space-y-4">
    <Input label="Tên mục tiêu" value={form.name} maxLength={100} onChange={(event) => change('name', event.target.value)} required />
    <Input label="Mô tả mục tiêu" value={form.description} maxLength={500} onChange={(event) => change('description', event.target.value)} />
    <Input label="Số tiền mục tiêu (đ)" type="number" min="0.01" max={Number.MAX_SAFE_INTEGER} step="0.01" value={form.targetAmount} onChange={(event) => change('targetAmount', event.target.value)} required />
    <Input label="Số tiền đã tiết kiệm (đ)" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="0.01" value={form.currentAmount} onChange={(event) => change('currentAmount', event.target.value)} required />
    <Input label="Hạn hoàn thành (không bắt buộc)" type="date" value={form.deadline} onChange={(event) => change('deadline', event.target.value)} />
    <p className="text-xs text-slate-500">Số tiền tiết kiệm được theo dõi riêng cho mục tiêu, không tự tạo giao dịch thu/chi.</p>
    <div className="flex gap-3"><Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button><Button type="submit" loading={saving}>Lưu mục tiêu</Button></div>
  </form></Modal>;
}

