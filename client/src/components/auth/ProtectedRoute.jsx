import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/queries/useAuth'

export default function ProtectedRoute({ children }) {
  const { currentUser, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <section className="bt-empty-state" aria-live="polite">
        <p>Checking your session...</p>
      </section>
    )
  }

  if (!currentUser) {
    const redirect = `${location.pathname}${location.search}`
    return <Navigate to={`/account?redirect=${encodeURIComponent(redirect)}`} replace />
  }

  return children || <Outlet />
}
