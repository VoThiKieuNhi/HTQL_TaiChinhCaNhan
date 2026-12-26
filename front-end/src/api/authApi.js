import api from './axios';

export const register = (data) => api.post('/auth/register', data);

export const login = (data) => api.post('/auth/login', data);
export const googleLogin = (credential, rememberMe = false, currentPassword) => api.post('/auth/google', { credential, rememberMe, ...(currentPassword ? { currentPassword } : {}) }, { headers: { 'X-Google-Auth-Source': 'gis-callback' } });

export const getProfile = () => api.get('/auth/profile');

export const updateProfile = (data) => api.put('/auth/profile', data);
