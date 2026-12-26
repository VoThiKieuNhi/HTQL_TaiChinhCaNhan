import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Modal from '../Modal';
import Button from '../Button';
import Input from '../Input';
import Select from '../Select';
import * as api from '../../api/transactionApi';
import { getErrorMessage } from '../../utils/format';
import { localDate } from '../../utils/finance';

export default function TransactionForm({ transaction, type, categories, onClose }) {
  const [form, setForm] = useState({
    type: transaction?.type || type || 'expense', amount: transaction?.amount || '',
    category: transaction?.category?.id || transaction?.category?._id || '',
    date: localDate(transaction?.date || new Date()), note: transaction?.note || '',
  });
  const [saving, setSaving] = useState(false);
  const available = categories.filter((category) => category.type === form.type);
  const change = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const dateUnchanged = transaction && form.date === localDate(transaction.date);
      const payload = { ...form, amount: Number(form.amount), date: dateUnchanged ? transaction.date : `${form.date}T12:00:00+07:00` };
      if (transaction) await api.updateTransaction(transaction.id || transaction._id, payload);
      else await api.createTransaction(payload);
      toast.success(transaction ? 'Đã cập nhật giao dịch' : 'Đã thêm giao dịch');
      onClose();
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setSaving(false); }
  };
  return <Modal isOpen onClose={() => { if (!saving) onClose(); }} title={transaction ? 'Sửa giao dịch' : type === 'income' ? 'Thêm khoản thu' : type === 'expense' ? 'Thêm khoản chi' : 'Thêm giao dịch'}>
    <form onSubmit={submit} className="space-y-4">
      <Select label="Loại giao dịch" value={form.type} disabled={Boolean(type)} onChange={(event) => setForm({ ...form, type: event.target.value, category: '' })} options={[{ value: 'income', label: 'Thu nhập' }, { value: 'expense', label: 'Chi tiêu' }]} />
      <Input label="Số tiền (đ)" type="number" min="0.01" max={Number.MAX_SAFE_INTEGER} step="0.01" value={form.amount} onChange={(event) => change('amount', event.target.value)} required />
      <Select label="Danh mục" value={form.category} onChange={(event) => change('category', event.target.value)} options={[{ value: '', label: 'Chọn danh mục' }, ...available.map((category) => ({ value: category.id || category._id, label: category.name }))]} required />
      {!available.length && <p className="text-sm text-amber-600">Chưa có danh mục phù hợp. <Link to="/categories" className="underline">Tạo danh mục trước</Link>.</p>}
      <Input label="Ngày giao dịch" type="date" value={form.date} onChange={(event) => change('date', event.target.value)} required />
      <Input label="Mô tả / ghi chú" maxLength={500} value={form.note} onChange={(event) => change('note', event.target.value)} placeholder="Ví dụ: Ăn trưa, nhận lương..." />
      <div className="flex gap-3"><Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Hủy</Button><Button type="submit" loading={saving} disabled={!form.category}>Lưu giao dịch</Button></div>
    </form>
  </Modal>;
}
