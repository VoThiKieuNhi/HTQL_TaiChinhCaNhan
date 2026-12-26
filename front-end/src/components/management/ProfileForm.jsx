import { useState } from 'react';
import { LuUserRound, LuMail, LuPhone, LuMapPin, LuBriefcaseBusiness, LuCalendarDays, LuBanknote, LuShieldCheck, LuLockKeyhole, LuEye, LuEyeOff, LuSave } from 'react-icons/lu';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/format';

function ProfileField({ label, name, icon: Icon, wide = false, password = false, ...props }) {
  const [visible, setVisible] = useState(false);
  return <label className={`manage-profile-field${wide ? ' wide' : ''}`} htmlFor={`profile-${name}`}><span>{label}{props.required && <b className="manage-expense"> *</b>}</span><span className="manage-input-icon"><Icon aria-hidden="true" /><input id={`profile-${name}`} name={name} {...props} type={password ? visible ? 'text' : 'password' : props.type || 'text'} />{password && <button type="button" aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <LuEyeOff /> : <LuEye />}</button>}</span></label>;
}
const valuesFromUser = user => ({ name: user.name || '', email: user.email || '', birthday: user.birthday || '', phone: user.phone || '', address: user.address || '', occupation: user.occupation || '', estimatedIncome: user.estimatedIncome ?? '', avatar: undefined, currentPassword: '', newPassword: '', confirmPassword: '' });
export default function ProfileForm({ user, updateProfile }) {
  const { verifyEmail } = useAuth();
  const [form, setForm] = useState(() => valuesFromUser(user));
  const [codes, setCodes] = useState({ oldCode: '', newCode: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const onChange = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));
  const chooseAvatar = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 1048576) { setFormError('Vui lòng chọn ảnh PNG, JPEG hoặc WebP tối đa 1 MB.'); event.target.value = ''; return; }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const scale = Math.min(1, 256 / image.naturalWidth, 256 / image.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error();
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        setForm(previous => ({ ...previous, avatar: canvas.toDataURL('image/png') }));
        setFormError('');
      } catch { setFormError('Không thể xử lý ảnh. Vui lòng chọn ảnh khác.'); }
      finally { URL.revokeObjectURL(url); }
    };
    image.onerror = () => { URL.revokeObjectURL(url); setFormError('Không thể đọc ảnh. Vui lòng thử lại.'); };
    image.src = url;
  };
  const handleSubmit = async event => {
    event.preventDefault(); setFormError('');
    const changingPassword = form.currentPassword || form.newPassword || form.confirmPassword;
    if (changingPassword && (!form.currentPassword || form.newPassword.length < 8 || form.newPassword !== form.confirmPassword)) { setFormError('Nhập mật khẩu hiện tại và mật khẩu mới từ 8 ký tự; xác nhận phải khớp.'); return; }
    const payload = { name: form.name.trim(), birthday: form.birthday, phone: form.phone.trim(), address: form.address.trim(), occupation: form.occupation.trim(), estimatedIncome: form.estimatedIncome === '' ? null : Number(form.estimatedIncome) };
    if (form.email.trim().toLowerCase() !== user.email.toLowerCase()) payload.email = form.email.trim();
    if (form.avatar !== undefined) payload.avatar = form.avatar;
    if (changingPassword) { payload.currentPassword = form.currentPassword; payload.newPassword = form.newPassword; }
    setSubmitting(true);
    try { const updated = await updateProfile(payload); setForm(valuesFromUser(updated)); toast.success(updated.pendingEmail ? 'Đã lưu hồ sơ. Hãy xác minh email cũ và email mới.' : 'Cập nhật hồ sơ thành công'); }
    catch (error) { setFormError(getErrorMessage(error)); }
    finally { setSubmitting(false); }
  };
  const verify = async event => {
    event.preventDefault(); setSubmitting(true); setFormError('');
    try { const updated = await verifyEmail({ challengeId: user.emailChangeId, ...codes }); setForm(valuesFromUser(updated)); setCodes({ oldCode: '', newCode: '' }); toast.success('Đã xác minh và thay đổi email.'); }
    catch (error) { setFormError(getErrorMessage(error)); }
    finally { setSubmitting(false); }
  };
  const resend = async () => {
    setSubmitting(true); setFormError('');
    try { await api.post('/auth/email-changes', { email: user.pendingEmail }); await updateProfile({ name: user.name }); toast.success('Đã gửi mã mới tới hai hộp thư.'); }
    catch (error) { setFormError(getErrorMessage(error)); }
    finally { setSubmitting(false); }
  };
  return <div>
  <form className="manage-profile-form" onSubmit={handleSubmit}>
    <section className="manage-panel manage-profile-info"><div className="manage-profile-section-heading"><span className="manage-profile-icon blue"><LuUserRound /></span><div><h2>Thông tin cá nhân</h2><p>Cập nhật thông tin cơ bản của bạn.</p></div></div>
      <div className="manage-profile-fields">
        <ProfileField label="Họ và tên" name="name" icon={LuUserRound} value={form.name} onChange={onChange} required maxLength={100} autoComplete="name" />
        <ProfileField label="Ngày sinh" name="birthday" icon={LuCalendarDays} type="date" max={new Date().toLocaleDateString('en-CA')} value={form.birthday} onChange={onChange} />
        <ProfileField label="Email" name="email" icon={LuMail} type="email" value={form.email} onChange={onChange} required autoComplete="email" />
        <ProfileField label="Số điện thoại" name="phone" icon={LuPhone} type="tel" maxLength={25} value={form.phone} onChange={onChange} />
        <ProfileField label="Địa chỉ" name="address" icon={LuMapPin} maxLength={300} value={form.address} onChange={onChange} />
        <ProfileField label="Nghề nghiệp" name="occupation" icon={LuBriefcaseBusiness} maxLength={100} value={form.occupation} onChange={onChange} />
        <ProfileField label="Thu nhập ước tính hàng tháng (VND)" name="estimatedIncome" icon={LuBanknote} type="number" min="0" step="any" value={form.estimatedIncome} onChange={onChange} wide />
      </div><p className="manage-field-note">Thu nhập ước tính chỉ dùng cho hồ sơ và không tạo giao dịch. Khi đổi email, cần xác minh cả hai hộp thư.</p>
      <label className="manage-profile-field"><span>Ảnh đại diện (PNG, JPEG, WebP; tối đa 1 MB)</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseAvatar} /></label>{form.avatar && <img src={form.avatar} alt="Xem trước ảnh đại diện" width="80" height="80" style={{objectFit:'cover',borderRadius:'50%',marginTop:12}} />}
      {(user.avatar || form.avatar) && <button type="button" className="manage-text-button" onClick={() => setForm(previous => ({ ...previous, avatar: null }))}>Xóa ảnh đại diện</button>}
    </section>
    {user.provider !== 'google' && <section className="manage-panel manage-profile-security"><div className="manage-profile-section-heading"><span className="manage-profile-icon blue"><LuShieldCheck /></span><div><h2>Bảo mật tài khoản</h2><p>Đổi mật khẩu thường xuyên để bảo vệ tài khoản của bạn.</p></div></div>
      <div className="manage-profile-fields"><ProfileField label="Mật khẩu hiện tại" name="currentPassword" icon={LuLockKeyhole} password wide autoComplete="current-password" value={form.currentPassword} onChange={onChange} /><ProfileField label="Mật khẩu mới" name="newPassword" icon={LuLockKeyhole} password autoComplete="new-password" value={form.newPassword} onChange={onChange} /><ProfileField label="Xác nhận mật khẩu mới" name="confirmPassword" icon={LuLockKeyhole} password autoComplete="new-password" value={form.confirmPassword} onChange={onChange} /></div></section>}
    {formError && <p role="alert" className="manage-form-error">{formError}</p>}
    <div className="manage-form-actions"><button type="button" className="manage-secondary" disabled={submitting} onClick={() => { setForm(valuesFromUser(user)); setFormError(''); }}>Hủy</button><button type="submit" className="manage-primary" disabled={submitting}><LuSave />{submitting ? 'Đang lưu...' : 'Lưu thay đổi'}</button></div>
  </form>
  {user.pendingEmail && user.emailChangeId && <form className="manage-panel" onSubmit={verify}><h2>Xác minh email mới</h2><p>Mã đã gửi đến {user.email} và {user.pendingEmail}. Nhập cả hai mã trong vòng 5 phút.</p><div className="manage-profile-fields"><ProfileField label="Mã email hiện tại" name="oldCode" icon={LuMail} value={codes.oldCode} onChange={e => setCodes({ ...codes, oldCode: e.target.value })} required pattern="[0-9]{6}" maxLength={6} /><ProfileField label="Mã email mới" name="newCode" icon={LuMail} value={codes.newCode} onChange={e => setCodes({ ...codes, newCode: e.target.value })} required pattern="[0-9]{6}" maxLength={6} /></div><button className="manage-primary" disabled={submitting}>Xác minh email</button><button type="button" className="manage-secondary" disabled={submitting} onClick={resend}>Gửi lại mã</button></form>}
  </div>;
}
