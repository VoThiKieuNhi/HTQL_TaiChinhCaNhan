import { Navigate, Outlet, useLocation } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import { useAuth } from '../hooks/useAuth';
import { getHomePath } from '../utils/navigation';

export default function PublicRoute() {
  const { user, isAuthenticated, loading } = useAuth();
  const { pathname } = useLocation();

  if (loading) {
    return (
      <div className={`min-h-screen ${pathname === '/login' || pathname === '/register' ? 'bg-slate-50' : 'bg-slate-900'}`}>
        <PageLoader label="Đang tải..." />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getHomePath(user)} replace />;
  }

  return <Outlet />;
}
