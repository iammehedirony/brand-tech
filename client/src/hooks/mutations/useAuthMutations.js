import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import {
  login,
  logout,
  register,
} from '../../lib/services/authService'

const accessTokenKey = 'brandtech.accessToken'
const refreshTokenKey = 'brandtech.refreshToken'

function storeTokens(data) {
  if (data.accessToken) {
    window.localStorage.setItem(accessTokenKey, data.accessToken)
  }
  if (data.refreshToken) {
    window.localStorage.setItem(refreshTokenKey, data.refreshToken)
  }
  return data.user
}

export function useAuthMutations() {
  const queryClient = useQueryClient()
  const signInMutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, storeTokens(data))
    },
  })
  const signUpMutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, storeTokens(data))
    },
  })
  const signOutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      window.localStorage.removeItem(accessTokenKey)
      window.localStorage.removeItem(refreshTokenKey)
      queryClient.removeQueries({ queryKey: queryKeys.auth.currentUser })
    },
  })

  return {
    signIn: signInMutation.mutateAsync,
    signUp: signUpMutation.mutateAsync,
    signOut: signOutMutation.mutate,
  }
}

export default useAuthMutations
