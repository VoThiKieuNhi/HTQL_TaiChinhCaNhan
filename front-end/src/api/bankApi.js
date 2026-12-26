import api from './axios';
export const listConnections = () => api.get('/bank-connections');
export const createConnection = body => api.post('/bank-connections', body);
export const disconnectConnection = id => api.delete(`/bank-connections/${id}`);
export const listBankEvents = id => api.get(`/bank-connections/${id}/events`);
export const reviewBankEvent = (id, eventId, body) => api.patch(`/bank-connections/${id}/events/${eventId}`, body);
