import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../Modal';
import Input from '../Input';
import Button from '../Button';
import { addFunds, undoLastFund } from '../../api/goalApi';
import { localDate } from '../../utils/finance';
import { formatCurrency, getErrorMessage } from '../../utils/format';

export function AddFundsForm({ goal, onClose }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(localDate());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const submit = async event => {
    event.preventDefault();
    if (pending.current) return;
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 || Number(amount) > Number.MAX_SAFE_INTEGER || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) { setError('Vui lòng nhập số tiền dương và ngày hợp lệ.'); return; }
    pending.current = true; setSaving(true); setError('');
    try {
      const response = await addFunds(goal._id, { amount: Number(amount), date: `${date}T12:00:00+07:00`, note: note.trim() });
      if (!goal.completedAt && goal.currentAmount < goal.targetAmount && response.data.data.goal.currentAmount >= response.data.data.goal.targetAmount) toast.success('Chúc mừng! Bạn đã hoàn thành mục tiêu.');
      toast.success('Đã thêm tiền vào mục tiêu thành công'); onClose();
    } catch (failure) { setError(getErrorMessage(failure)); }
    finally { pending.current = false; setSaving(false); }
  };
  return <Modal isOpen title="Thêm tiền vào mục tiêu" onClose={() => { if (!pending.current) onClose(); }}><form className="goal-funding-form" onSubmit={submit}>
    <p className="goal-funding-name">{goal.name}</p>
    <Input label="Số tiền thêm (đ)" type="number" min="0.01" step="0.01" max={Number.MAX_SAFE_INTEGER} value={amount} onChange={event => setAmount(event.target.value)} required disabled={saving} />
    <Input label="Ngày thêm tiền" type="date" value={date} onChange={event => setDate(event.target.value)} required disabled={saving} />
    <Input label="Ghi chú (không bắt buộc)" maxLength={500} value={note} onChange={event => setNote(event.target.value)} disabled={saving} />
    <p>Khoản tiền được ghi nhận cho mục tiêu, không tự tạo giao dịch thu/chi.</p>
    {error && <p role="alert" className="expense-amount">{error}</p>}
    <div className="goal-funding-actions"><Button type="button" variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button><Button type="submit" loading={saving}>Xác nhận thêm tiền</Button></div>
  </form></Modal>;
}


export function FundingTimeline({ goal, onUpdated }) {
  const [updated, setUpdated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const current = updated || goal;
  const items = [...(current.fundingHistory || [])].reverse();
  const undo = async () => {
    if (pending.current || !items.length) return;
    if (!window.confirm('Bạn có chắc muốn hoàn tác khoản đóng góp gần nhất?')) return;
    pending.current = true; setBusy(true); setError('');
    try {
      const response = await undoLastFund(current._id, items[0]._id);
      setUpdated(response.data.data.goal); onUpdated?.(response.data.data.goal);
      toast.success('Đã hoàn tác khoản đóng góp.');
    } catch (failure) { setError(getErrorMessage(failure)); }
    finally { pending.current = false; setBusy(false); }
  };
  return <div>{!items.length ? <p className="dashboard-empty">Chưa có khoản đóng góp nào cho mục tiêu này.</p> : <><button className="tx-secondary expense-amount goal-undo" disabled={busy} onClick={undo}>{busy ? 'Đang hoàn tác...' : 'Hoàn tác khoản gần nhất'}</button><ol className="goal-funding-timeline">{items.map((item, index) => <li key={item._id || index}><time>{localDate(item.date).split('-').reverse().join('/')}</time><strong>{'+' + formatCurrency(item.amount)}</strong>{item.note && <p>{item.note}</p>}</li>)}</ol></>}{error && <p role="alert" className="expense-amount">{error}</p>}<p className="goal-history-note">Lịch sử chỉ gồm các lần “Thêm tiền”; số tiền khởi tạo và chỉnh sửa thủ công không phải khoản đóng góp.</p></div>;
}
export function FundingHistory({ goal, onClose }) {
  return <Modal isOpen title="Lịch sử đóng góp" onClose={onClose}><p className="goal-funding-name">{goal.name}</p><FundingTimeline goal={goal} /></Modal>;
}
