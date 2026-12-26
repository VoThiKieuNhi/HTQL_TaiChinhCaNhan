import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';
import { clearAuthStorage, getToken, setToken } from '../utils/storage';
import { notifyFinanceChange } from '../hooks/useFinanceQuery';

const api = axios.create({ baseURL: API_BASE_URL, withCredentials: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' } });
api.interceptors.request.use(config => {
  const token = getToken();
  if (token && config.url !== '/auth/google') config.headers.Authorization = `Bearer ${token}`;
  return config;
});
let refreshing;
export const refreshAccess = () => {
  if (!refreshing) {
    const run = async () => { const response = await api.post('/auth/refresh'); setToken(response.data.data.token); return response; };
    refreshing = (navigator.locks ? navigator.locks.request('pfm-refresh-session', run) : run()).finally(() => { refreshing = null; });
  }
  return refreshing;
};
api.interceptors.response.use(response => {
  if (['post', 'put', 'patch', 'delete'].includes(response.config.method) && /^\/(transactions|categories|budgets|goals)(\/|$)/.test(response.config.url)) notifyFinanceChange();
  return response;
}, async error => {
  const config = error.config;
  const authEntry = /^\/auth\/(login|register|google|refresh|logout|password-resets)/.test(config?.url || '');
  if (error.response?.status === 401 && !authEntry && !config._retried) {
    config._retried = true;
    try { await refreshAccess(); config.headers.Authorization = `Bearer ${getToken()}`; return await api(config); }
    catch { clearAuthStorage(); window.dispatchEvent(new Event('auth-session-ended')); }
  }
  return Promise.reject(error);
});
export const setAuthToken = setToken;
export default api;
