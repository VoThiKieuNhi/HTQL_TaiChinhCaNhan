import api from './axios';

export const getMonthlyStatistics = (params) => api.get('/statistics/monthly', { params });

export const getCategoryStatistics = (params) => api.get('/statistics/categories', { params });
