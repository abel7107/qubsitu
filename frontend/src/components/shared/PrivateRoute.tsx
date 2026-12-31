// Protected route wrapper. Renders the nested route outlet only when the user is
// authenticated; otherwise redirects to the login page. Role-based checks are
// delegated to individual pages/features that read `role` from useAuth.

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/authContext'

export function PrivateRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  // While the initial auth state resolves, render nothing to avoid flashing
  // protected content. With memory-only token storage this resolves immediately.
  if (isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
