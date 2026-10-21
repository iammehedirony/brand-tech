import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { login, logout, register } from '../../lib/services/authService'
import { mergeGuestCart } from '../../lib/services/commerceService'
import { useCartStore } from '../../store/useCartStore'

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

async function hydrateCommerce(queryClient) {
  const items = useCartStore.getState().storedCart?.items || []
  if (items.length) {
    await mergeGuestCart(items.map(({ id, quantity }) => ({ productId: Number(id), quantity })))
    useCartStore.setState({
      storedCart: { version: 1, items: [] },
    })
    useCartStore.getState().persist()
  }
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.commerce.cart }),
    queryClient.invalidateQueries({ queryKey: queryKeys.commerce.wishlist }),
    queryClient.invalidateQueries({ queryKey: queryKeys.commerce.compare }),
  ])
}

export function clearSession(queryClient) {
  window.localStorage.removeItem(accessTokenKey)
  window.localStorage.removeItem(refreshTokenKey)
  queryClient.removeQueries({ queryKey: queryKeys.auth.currentUser })
  queryClient.removeQueries({ queryKey: ['user'] })
  queryClient.removeQueries({ queryKey: ['commerce'] })
  queryClient.removeQueries({ queryKey: ['orders'] })
  queryClient.removeQueries({ queryKey: ['builder', 'builds'] })
}

export function useAuthMutations() {
  const queryClient = useQueryClient()
  const signInMutation = useMutation({
    mutationFn: login,
    onSuccess: async (data) => {
      const user = storeTokens(data)
      queryClient.setQueryData(queryKeys.auth.currentUser, user)
      queryClient.setQueryData(queryKeys.user.profile, user)
      queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses })
      await hydrateCommerce(queryClient)
    },
  })
  const signUpMutation = useMutation({
    mutationFn: register,
    onSuccess: async (data) => {
      const user = storeTokens(data)
      queryClient.setQueryData(queryKeys.auth.currentUser, user)
      queryClient.setQueryData(queryKeys.user.profile, user)
      queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses })
      await hydrateCommerce(queryClient)
    },
  })
  const signOutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearSession(queryClient)
    },
  })

  return {
    signIn: signInMutation.mutateAsync,
    signUp: signUpMutation.mutateAsync,
    signOut: () => signOutMutation.mutateAsync(),
    isSigningIn: signInMutation.isPending,
    isSigningUp: signUpMutation.isPending,
    isSigningOut: signOutMutation.isPending,
  }
}

export default useAuthMutations
