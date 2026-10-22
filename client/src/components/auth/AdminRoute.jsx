import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../hooks/queries/useAuth'
import { isStaff } from '../../lib/admin'

export default function AdminRoute({ children }) {
  const { currentUser, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="bt-route-loading" role="status">
        Checking access...
      </div>
    )
  }

  if (currentUser && !isStaff(currentUser)) {
    return <Navigate to="/" replace />
  }

  return children || <Outlet />
}
