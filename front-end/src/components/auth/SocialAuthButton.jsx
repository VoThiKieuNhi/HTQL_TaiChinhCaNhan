import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FcGoogle } from 'react-icons/fc';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/format';
import { loadGoogleIdentity } from '../../utils/googleIdentity';
import AuthInput from './AuthInput';

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

export default function SocialAuthButton({ registering = false, rememberMe = false }) {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const container = useRef(null);
  const submitting = useRef(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [linkCredential, setLinkCredential] = useState('');
  const [linkPassword, setLinkPassword] = useState('');

  const confirmLink = async (event) => {
    event.preventDefault();
    if (loading || !linkCredential) return;
    setLoading(true); setError('');
    try {
      await loginWithGoogle(linkCredential, rememberMe, linkPassword);
      setLinkCredential(''); setLinkPassword('');
      sessionStorage.removeItem('pfm_allow_user_app');
      toast.success('Liên kết và đăng nhập Google thành công!');
      navigate('/dashboard', { replace: true });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally { setLoading(false); setLinkPassword(''); }
  };

  useEffect(() => {
    if (!clientId) return;
    let active = true;
    let observer;
    const host = container.current;
    loadGoogleIdentity().then((identity) => {
      if (!active) return;
      identity.initialize({
        client_id: clientId, auto_select: false,
        callback: async ({ credential }) => {
          if (!active || !credential || submitting.current) return;
          submitting.current = true;
          setLoading(true); setError('');
          try {
            await loginWithGoogle(credential, rememberMe);
            if (!active) return;
            sessionStorage.removeItem('pfm_allow_user_app');
            toast.success('Đăng nhập Google thành công!');
            navigate('/dashboard', { replace: true });
          } catch (failure) {
            if (active) {
              if (failure?.response?.data?.code === 'GOOGLE_LINK_PASSWORD_REQUIRED') setLinkCredential(credential);
              setError(getErrorMessage(failure));
            }
          } finally {
            submitting.current = false;
            if (active) setLoading(false);
          }
        },
      });
      let previousWidth;
      const render = () => {
        const width = Math.min(400, Math.floor(host.clientWidth));
        if (width === previousWidth || width <= 0) return;
        previousWidth = width;
        host.replaceChildren();
        identity.renderButton(host, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular',
          text: registering ? 'signup_with' : 'signin_with', locale: 'vi', width,
        });
      };
      render();
      observer = new ResizeObserver(render);
      observer.observe(host);
      setReady(true);
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; observer?.disconnect(); host?.replaceChildren(); };
  }, [loginWithGoogle, navigate, registering, attempt, rememberMe]);

  return <div className="auth-social" aria-busy={loading}>
    <div className="auth-divider"><span>Hoặc {registering ? 'đăng ký' : 'đăng nhập'} với</span></div>
    <div ref={container} className="auth-google-identity" style={{ display: loading || linkCredential ? 'none' : undefined }} />
    {(!ready || loading) && !linkCredential && <button type="button" className="auth-google" disabled><FcGoogle />{loading ? 'Đang xác minh...' : `${registering ? 'Đăng ký' : 'Đăng nhập'} với Google`}</button>}
    {!clientId && <small>Đăng nhập Google chưa được cấu hình.</small>}
    {clientId && !ready && !error && <small role="status">Đang tải Google...</small>}
    {error && <><p className="auth-form-error" role="alert">{error}</p>{!ready && <button type="button" className="auth-google-retry" onClick={() => { setError(''); setAttempt((value) => value + 1); }}>Thử lại</button>}</>}
    {linkCredential && <form className="auth-form" onSubmit={confirmLink}>
      <AuthInput label="Mật khẩu tài khoản hiện tại" type="password" required autoComplete="current-password" value={linkPassword} onChange={event => setLinkPassword(event.target.value)} />
      <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Đang xác nhận...' : 'Xác nhận liên kết Google'}</button>
      <button type="button" className="auth-google-retry" disabled={loading} onClick={() => { setLinkCredential(''); setLinkPassword(''); setError(''); }}>Hủy liên kết</button>
    </form>}
  </div>;
}
