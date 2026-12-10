import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './components/Layout';
import Explore from './pages/Explore';
import AuthPage from './pages/AuthPage';
import Bookings from './pages/Bookings';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';
import { Loader } from './components/UI';

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Loader label="Preparing your workspace" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Explore />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="bookings" element={<Protected roles={['RENTER']}><Bookings /></Protected>} />
        <Route path="owner" element={<Protected roles={['OWNER']}><OwnerDashboard /></Protected>} />
        <Route path="admin" element={<Protected roles={['ADMIN']}><AdminDashboard /></Protected>} />
        <Route path="profile" element={<Protected><Profile /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
