import { useCallback, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';
import api, { setAuthToken, refreshAccess } from '../api/axios';
import { AuthContext } from './contexts';
import {
  clearAuthStorage,
  getStoredUser,
  getToken,
  setStoredUser,
  setToken,
} from '../utils/storage';



export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = Boolean(user && getToken());

  const handleAuthSuccess = useCallback((data) => {
    const { user: userData, token } = data;
    setToken(token);
    setAuthToken(token);
    setStoredUser(userData);
    setUser(userData);
    return userData;
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials);
    return handleAuthSuccess(data.data);
  }, [handleAuthSuccess]);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    return handleAuthSuccess(data.data);
  }, [handleAuthSuccess]);

  const logout = useCallback(() => {
    const request = api.post('/auth/logout');
    window.google?.accounts?.id?.disableAutoSelect();
    clearAuthStorage();
    setUser(null);
    return request.catch(() => { window.alert('Chưa thu hồi được phiên trên máy chủ. Vui lòng kiểm tra kết nối và đăng nhập, sau đó đăng xuất lại.'); });
  }, []);

  const loginWithGoogle = useCallback(async (credential, rememberMe = false, currentPassword) => {
    const { data } = await authApi.googleLogin(credential, rememberMe, currentPassword);
    return handleAuthSuccess(data.data);
  }, [handleAuthSuccess]);

  const refreshProfile = useCallback(async () => {
    const { data } = await authApi.getProfile();
    const profile = data.data.user;
    setStoredUser(profile);
    setUser(profile);
    return profile;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await authApi.updateProfile(payload);
    if (data.data.token) setToken(data.data.token);
    const profile = data.data.user;
    setStoredUser(profile);
    setUser(profile);
    return profile;
  }, []);

  const verifyEmail = useCallback(async (payload) => {
    const { data } = await api.post('/auth/email-changes/verify', payload);
    return handleAuthSuccess(data.data);
  }, [handleAuthSuccess]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (!getToken()) {
          const { data } = await refreshAccess();
          setStoredUser(data.data.user);
          setUser(data.data.user);
        }
        await refreshProfile();
      } catch {
        clearAuthStorage();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
    const ended = () => { clearAuthStorage(); setUser(null); };
    window.addEventListener('auth-session-ended', ended);
    return () => window.removeEventListener('auth-session-ended', ended);
  }, [refreshProfile]);

  const isAdmin = user?.role === 'admin';

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated,
      isAdmin,
      login,
      loginWithGoogle,
      register,
      logout,
      refreshProfile,
      updateProfile,
      verifyEmail,
    }),
    [
      user,
      loading,
      isAuthenticated,
      isAdmin,
      login,
      loginWithGoogle,
      register,
      logout,
      refreshProfile,
      updateProfile,
      verifyEmail,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}



