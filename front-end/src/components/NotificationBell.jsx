import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuBell } from 'react-icons/lu';
import api from '../api/axios';
import { useFinanceRevision } from '../hooks/useFinanceQuery';
import { getErrorMessage } from '../utils/format';

export default function NotificationBell() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const revision = useFinanceRevision();
  const load = useCallback(async () => {
    try { const response = await api.get('/notifications', { params: { page } }); setData(response.data.data); setError(''); }
    catch (error) { setError(getErrorMessage(error)); }
  }, [page]);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try { const response = await api.get('/notifications', { params: { page } }); if (active) { setData(response.data.data); setError(''); } }
      catch (error) { if (active) setError(getErrorMessage(error)); }
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [page, revision]);
  const act = async (id, remove = false) => {
    if (busy) return;
    setBusy(true);
    try {
      if (remove) await api.delete(`/notifications/${id}`);
      else await api.patch(`/notifications/${id}`, { read: true });
      await load();
    } catch (error) { setError(getErrorMessage(error)); }
    finally { setBusy(false); }
  };
  return <details className="header-dropdown notification-dropdown"><summary className="notification-button" aria-label={`Thông báo${data?.unreadCount ? `, ${data.unreadCount} chưa đọc` : ''}`}><LuBell size={22} />{data?.unreadCount > 0 && <span className="notification-count">{data.unreadCount > 99 ? '99+' : data.unreadCount}</span>}</summary>
    <div className="header-popover notification-list"><strong>Thông báo</strong><button disabled={busy || !data?.unreadCount} onClick={() => act('read-all')}>Đánh dấu tất cả đã đọc</button>
      {error && <p role="alert">{error} <button onClick={load}>Thử lại</button></p>}
      {!data && !error && <p role="status">Đang tải thông báo...</p>}
      {data?.notifications.length === 0 && <p>Chưa có thông báo.</p>}
      {data?.notifications.map(item => <article key={item._id} className={item.readAt ? '' : 'notification-unread'}><Link to={item.href}>{item.message}</Link><small>{new Date(item.createdAt).toLocaleString('vi-VN')}</small><div>{!item.readAt && <button disabled={busy} onClick={() => act(item._id)}>Đã đọc</button>}<button disabled={busy} onClick={() => act(item._id, true)}>Xóa</button></div></article>)}
      {data?.total > 20 && <div className="notification-pages"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Trước</button><span>Trang {page}</span><button disabled={page * 20 >= data.total} onClick={() => setPage(page + 1)}>Sau</button></div>}
    </div></details>;
}
