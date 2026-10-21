import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { getCurrentUser } from '../../lib/services/authService'

const accessTokenKey = 'brandtech.accessToken'

export function useAuth() {
  const hasToken = Boolean(window.localStorage.getItem(accessTokenKey))
  const userQuery = useQuery({
    queryKey: queryKeys.auth.currentUser,
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
  })

  return {
    currentUser: userQuery.data || null,
    isLoading: hasToken && userQuery.isLoading,
    isAuthenticated: Boolean(userQuery.data),
    error: userQuery.error,
  }
}

export default useAuth
