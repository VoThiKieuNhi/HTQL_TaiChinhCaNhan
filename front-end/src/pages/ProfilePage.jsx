import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import ProfileSummary from '../components/management/ProfileSummary';
import ProfileForm from '../components/management/ProfileForm';
import { getErrorMessage } from '../utils/format';
import '../styles/management.css';

export default function ProfilePage() {
  const { user, refreshProfile, updateProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    refreshProfile().catch((failure) => { if (active) setError(getErrorMessage(failure)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshProfile]);
  return <div className="manage-page profile-page">
    {loading ? <div className="manage-empty" role="status">Đang tải hồ sơ...</div> : error ? <div className="manage-empty" role="alert">{error}<button className="manage-secondary" onClick={() => window.location.reload()}>Thử lại</button></div> : user && <div className="manage-profile-layout"><ProfileSummary user={user} /><ProfileForm user={user} updateProfile={updateProfile} /></div>}
  </div>;
}
