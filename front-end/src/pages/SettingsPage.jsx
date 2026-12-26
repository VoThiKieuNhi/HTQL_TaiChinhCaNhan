import { useState } from 'react';
import { LuSun, LuWallet, LuLayoutDashboard, LuShieldCheck, LuDownload, LuBell, LuTriangleAlert } from 'react-icons/lu';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { useSettings } from '../hooks/useSettings';
import { getTransactions } from '../api/transactionApi';
import { exportRevenueToExcel } from '../utils/exportExcel';
import { getErrorMessage } from '../utils/format';
import { formatMoney } from '../utils/preferences';
import Input from '../components/Input';
import Button from '../components/Button';
import DeleteAccountDialog from '../components/DeleteAccountDialog';
import '../styles/transactions.css';
import '../styles/settings.css';

function Section({ icon: Icon, title, children, tone = 'blue' }) {
  return <section className={'dashboard-panel settings-card ' + tone}><div className="settings-heading"><span><Icon size={23} /></span><h2>{title}</h2></div>{children}</section>;
}
const notificationLabels = { budgetWarning: 'Chi tiêu đạt 80% ngân sách', budgetExceeded: 'Đạt hoặc vượt ngân sách', goalProgress: 'Đạt 80% mục tiêu tài chính', goalCompleted: 'Hoàn thành mục tiêu tài chính', reminder: 'Nhắc ghi chép giao dịch trong ứng dụng' };
export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { settings, loading, error, save, reload } = useSettings();
  const [draft, setDraft] = useState(null);
  const values = draft || settings;
  const change = (key, value) => setDraft({ ...values, [key]: value });
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [preferenceError, setPreferenceError] = useState('');
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [exportError, setExportError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const savePreferences = async () => {
    if (savingPreferences) return;
    setSavingPreferences(true); setPreferenceError('');
    try {
      const { theme, accent, currency, locale, grouping, symbolPosition, pageSize, notifications } = values;
      await save({ theme, accent, currency, locale, grouping, symbolPosition, pageSize, notifications });
      setDraft(null); toast.success('Đã lưu cài đặt tài khoản.');
    } catch (error) { setPreferenceError(getErrorMessage(error)); }
    finally { setSavingPreferences(false); }
  };
  const changePassword = async event => {
    event.preventDefault(); if (saving) return;
    setPasswordError(''); setPasswordSuccess('');
    if (password.newPassword !== password.confirm) { setPasswordError('Mật khẩu xác nhận không khớp.'); return; }
    if (new TextEncoder().encode(password.newPassword).length > 72) { setPasswordError('Mật khẩu mới không được vượt quá 72 byte.'); return; }
    setSaving(true);
    try { await updateProfile({ currentPassword: password.currentPassword, newPassword: password.newPassword }); setPassword({ currentPassword: '', newPassword: '', confirm: '' }); setPasswordSuccess('Đã đổi mật khẩu thành công.'); }
    catch (error) { setPasswordError(getErrorMessage(error)); }
    finally { setSaving(false); }
  };
  const exportData = async () => {
    if (exporting) return;
    setExporting(true); setExportMessage(''); setExportError('');
    try { const response = await getTransactions(); const rows = response.data.data.transactions; if (!rows.length) { setExportMessage('Chưa có giao dịch để xuất.'); return; } exportRevenueToExcel(rows); setExportMessage('Đã tạo file Excel giao dịch.'); }
    catch (error) { setExportError(getErrorMessage(error)); }
    finally { setExporting(false); }
  };
  if (loading) return <div className="dashboard-panel" role="status">Đang tải cài đặt tài khoản...</div>;
  if (error) return <div className="dashboard-error" role="alert">{error}<button onClick={reload}>Thử lại</button></div>;
  return <div className="finance-page settings-page"><div className="settings-grid">
    <Section icon={LuSun} title="Giao diện">
      <label className="tx-field">Chế độ giao diện<select value={values.theme} onChange={e => change('theme', e.target.value)}><option value="light">Sáng</option><option value="dark">Tối</option><option value="system">Tự động theo hệ thống</option></select></label>
      <label className="tx-field">Màu chủ đạo<select value={values.accent} onChange={e => change('accent', e.target.value)}><option value="blue">Xanh dương pastel</option><option value="green">Xanh lá pastel</option><option value="purple">Tím pastel</option><option value="pink">Hồng pastel</option></select></label>
      <div className={'settings-preview preview-' + values.theme} style={{ '--preview-accent': { blue: '#3b82f6', green: '#059669', purple: '#8b5cf6', pink: '#db2777' }[values.accent] }} aria-label="Xem trước giao diện"><div /><section><span /><span /><span /></section><p>Xem trước · Áp dụng toàn website sau khi lưu</p></div>
    </Section>
    <Section icon={LuWallet} title="Định dạng tài chính" tone="green">
      <label className="tx-field">Đơn vị tiền tệ<select value={values.currency} onChange={e => change('currency', e.target.value)}><option>VND</option><option>USD</option><option>EUR</option></select></label>
      <label className="tx-field">Định dạng số<select value={values.locale} onChange={e => change('locale', e.target.value)}><option value="vi-VN">Tiếng Việt — 1.234,56</option><option value="en-US">Tiếng Anh — 1,234.56</option><option value="de-DE">Tiếng Đức — 1.234,56</option></select></label>
      <label className="tx-field">Vị trí ký hiệu<select value={values.symbolPosition} onChange={e => change('symbolPosition', e.target.value)}><option value="before">Trước số tiền</option><option value="after">Sau số tiền</option></select></label>
      <label className="settings-toggle"><input type="checkbox" checked={values.grouping} onChange={e => change('grouping', e.target.checked)} />Dấu phân cách hàng nghìn</label>
      <div className="settings-money"><small>Ví dụ định dạng</small><strong>{formatMoney(1234567.89, values)}</strong></div>
      <p>Chỉ đổi định dạng và ký hiệu hiển thị. Không có dịch vụ tỷ giá, không quy đổi hay thay đổi số tiền đã lưu. Dữ liệu giao dịch gốc vẫn là VND.</p>
    </Section>
    <Section icon={LuLayoutDashboard} title="Hiển thị" tone="purple">
      <label className="tx-field">Số giao dịch mỗi trang<select aria-label="Số dòng mặc định" value={values.pageSize} onChange={e => change('pageSize', Number(e.target.value))}>{[5, 10, 20, 50].map(size => <option key={size} value={size}>{size} giao dịch</option>)}</select></label><p>Áp dụng cho danh sách giao dịch, thu nhập, chi tiêu và lịch sử giao dịch. Cài đặt được lưu theo tài khoản, kể cả khi đăng nhập trên thiết bị khác.</p>
    </Section>
    <Section icon={LuBell} title="Thông báo" tone="purple">
      {Object.entries(notificationLabels).map(([key, label]) => <label className="settings-toggle" key={key}><input type="checkbox" checked={values.notifications[key]} onChange={e => change('notifications', { ...values.notifications, [key]: e.target.checked })} />{label}</label>)}
      <p>Thông báo xuất hiện tại chuông trong ứng dụng. Lời nhắc được kiểm tra khi bạn mở ứng dụng, tối đa một lần mỗi ngày (giờ Việt Nam). Tắt một loại sẽ ngừng tạo thông báo mới; các thông báo cũ vẫn được giữ.</p>
    </Section>
    <div className="settings-save"><button className="tx-primary" disabled={savingPreferences || !draft} onClick={savePreferences}>{savingPreferences ? 'Đang lưu...' : 'Lưu cài đặt'}</button><button className="tx-secondary" disabled={savingPreferences || !draft} onClick={() => setDraft(null)}>Hủy thay đổi</button>{preferenceError && <p role="alert">{preferenceError}</p>}</div>
    <Section icon={LuShieldCheck} title="Bảo mật tài khoản">
      {user.provider === 'google' ? <p>Bạn đăng nhập bằng Google. Hãy thay đổi mật khẩu trong phần bảo mật của tài khoản Google; ứng dụng không lưu mật khẩu Google.</p> : <form onSubmit={changePassword} className="settings-password">
        <Input label="Mật khẩu hiện tại" type="password" autoComplete="current-password" required value={password.currentPassword} onChange={e => setPassword({ ...password, currentPassword: e.target.value })} />
        <Input label="Mật khẩu mới" type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={e => setPassword({ ...password, newPassword: e.target.value })} />
        <Input label="Xác nhận mật khẩu mới" type="password" autoComplete="new-password" minLength={8} required value={password.confirm} onChange={e => setPassword({ ...password, confirm: e.target.value })} />
        <small>Mật khẩu mới có ít nhất 8 ký tự và tối đa 72 byte.</small>{passwordError && <p role="alert" className="expense-amount">{passwordError}</p>}{passwordSuccess && <p role="status" className="income-amount">{passwordSuccess}</p>}<Button type="submit" loading={saving}>Đổi mật khẩu</Button>
      </form>}
    </Section>
    <Section icon={LuDownload} title="Dữ liệu" tone="green"><p>Xuất toàn bộ giao dịch thành file Excel bằng tiện ích hiện có.</p><button className="tx-secondary" disabled={exporting} onClick={exportData}><LuDownload />{exporting ? 'Đang xuất...' : 'Xuất giao dịch Excel'}</button>{exportMessage && <p role="status">{exportMessage}</p>}{exportError && <p role="alert">{exportError}</p>}<small>File chứa giao dịch và giá trị gốc VND, không phải bản sao lưu toàn bộ tài khoản.</small></Section>
    <Section icon={LuTriangleAlert} title="Khu vực nguy hiểm" tone="rose"><p>Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu cá nhân. Bạn cần xác thực lại và nhập XÓA để xác nhận.</p><button className="tx-secondary expense-amount" onClick={() => setDeleting(true)}>Xóa tài khoản</button></Section>
  </div>{deleting && <DeleteAccountDialog onClose={() => setDeleting(false)} />}</div>;
}
