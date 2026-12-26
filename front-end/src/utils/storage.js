import { TOKEN_KEY, USER_KEY } from './constants';

// Access tokens live only in memory. Persistent authentication is handled by
// the server's HttpOnly refresh cookie, never by localStorage passwords/tokens.
let token = null;
localStorage.removeItem(TOKEN_KEY);
localStorage.removeItem(USER_KEY);
export const getToken = () => token;
export const setToken = value => { token = value; };
export const removeToken = () => { token = null; };
export const getStoredUser = () => {
  try { return JSON.parse(sessionStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
};
export const setStoredUser = user => sessionStorage.setItem(USER_KEY, JSON.stringify(user));
export const removeStoredUser = () => sessionStorage.removeItem(USER_KEY);
export const clearAuthStorage = () => { removeToken(); removeStoredUser(); };
