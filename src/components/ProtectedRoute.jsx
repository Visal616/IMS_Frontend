import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles }) => {
  const { user } = useAuth();

  // 1. Check if user is authenticated
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 2. Check if user has the required role (if roles are defined)
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // 3. Render the child route
  return <Outlet />;
};

export default ProtectedRoute;