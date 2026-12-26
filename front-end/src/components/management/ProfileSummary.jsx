import { LuUserRound, LuBriefcaseBusiness, LuBanknote, LuMapPin, LuCalendarDays, LuCrown } from 'react-icons/lu';
import { formatCurrency, formatDate } from '../../utils/format';

function ProfileInfoRow({ icon: Icon, label, value, tone }) {
  return <div className="manage-profile-row"><span className={`manage-profile-icon ${tone}`}><Icon /></span><div><span>{label}</span><strong>{value || 'Chưa cập nhật'}</strong></div></div>;
}

export default function ProfileSummary({ user }) {
  return <aside className="manage-panel manage-profile-summary">
    <div className="manage-profile-cover"><div className="manage-profile-avatar" aria-label={`Ảnh đại diện ${user.name}`}>{user.avatar ? <img src={user.avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'50%'}} /> : user.name?.trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase() || 'U'}</div></div>
    <div className="manage-profile-intro"><h2>{user.name}</h2><span className="manage-membership"><LuCrown />{user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</span><blockquote>“Quản lý tài chính tốt hơn mỗi ngày<br />vì một tương lai vững chắc.”</blockquote></div>
    <div className="manage-profile-details">
      <ProfileInfoRow icon={LuUserRound} label="Ngày sinh" value={user.birthday ? formatDate(user.birthday) : ''} tone="rose" />
      <ProfileInfoRow icon={LuBriefcaseBusiness} label="Nghề nghiệp" value={user.occupation} tone="purple" />
      <ProfileInfoRow icon={LuBanknote} label="Thu nhập ước tính" value={user.estimatedIncome == null ? '' : `${formatCurrency(user.estimatedIncome)} / tháng`} tone="green" />
      <ProfileInfoRow icon={LuMapPin} label="Địa chỉ" value={user.address} tone="blue" />
      <ProfileInfoRow icon={LuCalendarDays} label="Tham gia từ" value={user.createdAt ? formatDate(user.createdAt) : 'Chưa có thông tin'} tone="amber" />
    </div>
  </aside>;
}
