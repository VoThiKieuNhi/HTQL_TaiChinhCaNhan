import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

let revision = 0;
const listeners = new Set();
export const notifyFinanceChange = () => {
  revision += 1;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
export const useFinanceRevision = () => useSyncExternalStore(subscribe, () => revision);

// Ignore stale responses on filter changes, navigation and account changes.
export function useFinanceQuery(request) {
  const version = useFinanceRevision();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ request: null, version: -1, retry: -1, data: null, error: null });
  useEffect(() => {
    let active = true;
    request().then((data) => {
      if (active) setState({ request, version, retry, data, error: null });
    }).catch((error) => {
      if (active) setState({ request, version, retry, data: null, error });
    });
    return () => { active = false; };
  }, [request, version, retry]);
  const loading = state.request !== request || state.version !== version || state.retry !== retry;
  const refresh = useCallback(() => setRetry((value) => value + 1), []);
  return { data: loading ? null : state.data, error: loading ? null : state.error, loading, refresh };
}
