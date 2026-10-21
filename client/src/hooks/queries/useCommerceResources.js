import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addCartItem,
  addCompare,
  addWishlist,
  clearCart,
  fetchCart,
  fetchCompare,
  fetchWishlist,
  mergeGuestCart,
  removeCartItem,
  removeCompare,
  removeWishlist,
  updateCartItem,
} from '../../lib/services/commerceService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useCommerceQueries(enabled) {
  return {
    cartQuery: useQuery({
      queryKey: queryKeys.commerce.cart,
      queryFn: fetchCart,
      enabled,
    }),
    wishlistQuery: useQuery({
      queryKey: queryKeys.commerce.wishlist,
      queryFn: fetchWishlist,
      enabled,
    }),
    compareQuery: useQuery({
      queryKey: queryKeys.commerce.compare,
      queryFn: fetchCompare,
      enabled,
    }),
  }
}

export function useCommerceMutations() {
  const queryClient = useQueryClient()
  const invalidate = (key) => queryClient.invalidateQueries({ queryKey: key })

  return {
    addCartMutation: useMutation({
      mutationFn: addCartItem,
      onSuccess: (cart) => queryClient.setQueryData(queryKeys.commerce.cart, cart),
    }),
    updateCartMutation: useMutation({
      mutationFn: updateCartItem,
      onSuccess: (cart) => queryClient.setQueryData(queryKeys.commerce.cart, cart),
    }),
    removeCartMutation: useMutation({
      mutationFn: removeCartItem,
      onSuccess: (cart) => queryClient.setQueryData(queryKeys.commerce.cart, cart),
    }),
    clearCartMutation: useMutation({
      mutationFn: clearCart,
      onSuccess: (cart) => queryClient.setQueryData(queryKeys.commerce.cart, cart),
    }),
    mergeCartMutation: useMutation({
      mutationFn: mergeGuestCart,
      onSuccess: (cart) => queryClient.setQueryData(queryKeys.commerce.cart, cart),
    }),
    addWishlistMutation: useMutation({
      mutationFn: addWishlist,
      onSuccess: (products) => queryClient.setQueryData(queryKeys.commerce.wishlist, products),
    }),
    removeWishlistMutation: useMutation({
      mutationFn: removeWishlist,
      onSuccess: (products) => queryClient.setQueryData(queryKeys.commerce.wishlist, products),
    }),
    addCompareMutation: useMutation({
      mutationFn: addCompare,
      onSuccess: (products) => queryClient.setQueryData(queryKeys.commerce.compare, products),
    }),
    removeCompareMutation: useMutation({
      mutationFn: removeCompare,
      onSuccess: (products) => queryClient.setQueryData(queryKeys.commerce.compare, products),
    }),
    invalidate,
  }
}
