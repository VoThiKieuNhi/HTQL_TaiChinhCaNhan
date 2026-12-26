import { useCallback, useEffect, useState } from 'react';
import { SettingsContext } from './contexts';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import api from '../api/axios';
import { defaultSettings, setFinancialSettings } from '../utils/preferences';
import { getErrorMessage } from '../utils/format';
import { getStoredUser } from '../utils/storage';

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const { setTheme } = useTheme();
  const [state, setState] = useState({ id: null, settings: defaultSettings, error: '' });
  const [retry, setRetry] = useState(0);
  const id = user?.id;
  const settings = state.id === id ? state.settings : defaultSettings;
  const loading = Boolean(id && state.id !== id);
  const apply = useCallback(settings => {
    setFinancialSettings(settings);
    setTheme(settings.theme);
    document.documentElement.dataset.accent = settings.accent;
  }, [setTheme]);
  useEffect(() => {
    let active = true;
    apply(defaultSettings);
    if (id) api.get('/settings').then(({ data }) => {
      if (!active) return;
      apply(data.data.settings);
      setState({ id, settings: data.data.settings, error: '' });
    }).catch(error => { if (active) setState({ id, settings: defaultSettings, error: getErrorMessage(error) }); });
    return () => { active = false; };
  }, [id, retry, apply]);
  const save = async patch => {
    const { data } = await api.patch('/settings', patch);
    if (getStoredUser()?.id !== id) return data.data.settings;
    apply(data.data.settings);
    setState({ id, settings: data.data.settings, error: '' });
    return data.data.settings;
  };
  return <SettingsContext.Provider value={{ settings, loading, error: state.id === id ? state.error : '', save, reload: () => setRetry(value => value + 1) }}>
    <div className="preferences-root" key={`${id}-${settings.currency}-${settings.locale}-${settings.grouping}-${settings.symbolPosition}`}>{children}</div>
  </SettingsContext.Provider>;
}
