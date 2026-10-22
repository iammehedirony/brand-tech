import { useMemo } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCatalogQuery } from './queries/useCatalogQuery'
import { useAuth } from './queries/useAuth'
import { useAuthMutations, clearSession } from './mutations/useAuthMutations'
import { useCommerceMutations, useCommerceQueries } from './queries/useCommerceResources'
import { getSellingPrice, getStoreProducts } from '../lib/catalog'
import { normalizeCart, normalizeIds } from '../lib/commerce'
import { useCartStore } from '../store/useCartStore'
import { changePassword, createAddress, deleteAddress, updateProfile } from '../lib/services/userService'
import { queryKeys } from '../lib/query/queryKeys'

export function useCart() {
  const { db } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { signIn, signUp, signOut } = useAuthMutations()
  const queryClient = useQueryClient()
  const { cartQuery, wishlistQuery } = useCommerceQueries(Boolean(currentUser))
  const commerce = useCommerceMutations()
  const { storedCart, storedWishlist, persist } = useCartStore()
  const setCartState = useCartStore.setState
  const guestCart = useMemo(() => normalizeCart(storedCart), [storedCart])
  const products = useMemo(() => getStoreProducts(db), [db])
  const productMap = useMemo(
    () => new Map(products.map((product) => [Number(product.id), product])),
    [products],
  )
  const wishlist = currentUser
    ? (wishlistQuery.data || []).map((product) => Number(product.id))
    : normalizeIds(storedWishlist)
  const guestCartLines = useMemo(
    () =>
      guestCart.items
        .map((item) => {
          const product = productMap.get(item.id)
          if (!product) return null
          const stock = Math.max(0, Number(product.stock) || 0)
          const quantity = stock > 0 ? Math.min(item.quantity, stock) : item.quantity
          const price = getSellingPrice(product)
          return {
            id: item.id,
            product,
            price,
            quantity,
            requestedQuantity: item.quantity,
            stock,
            lineTotal: price * quantity,
          }
        })
        .filter(Boolean),
    [guestCart.items, productMap],
  )
  const cartLines = currentUser ? cartQuery.data?.items || [] : guestCartLines
  const cartItemCount = currentUser
    ? Number(cartQuery.data?.itemCount) || 0
    : cartLines.reduce((total, line) => total + (Number(line.quantity) || 0), 0)
  const cartCount = cartLines.length
  const subtotal = currentUser
    ? Number(cartQuery.data?.subtotal) || 0
    : cartLines.reduce((total, line) => total + line.lineTotal, 0)
  const wishlistProducts = currentUser
    ? wishlistQuery.data || []
    : wishlist.map((id) => productMap.get(id)).filter(Boolean)

  function persistGuest() {
    persist()
  }

  function addToCart(productId, quantity = 1) {
    const id = Number(productId)
    const product = productMap.get(id)
    const amount = Math.max(1, Math.floor(Number(quantity) || 1))
    if (!product || Number(product.stock) <= 0) return false
    if (currentUser) {
      commerce.addCartMutation.mutate({ productId: id, quantity: amount })
      return true
    }
    const existing = guestCart.items.find((item) => item.id === id)
    if ((existing?.quantity || 0) >= Number(product.stock)) return false
    const nextQuantity = Math.min(Number(product.stock), (existing?.quantity || 0) + amount)
    const items = existing
      ? guestCart.items.map((item) => item.id === id ? { ...item, quantity: nextQuantity } : item)
      : [...guestCart.items, { id, quantity: nextQuantity }]
    setCartState({ storedCart: { version: 1, items } })
    persistGuest()
    return true
  }

  function addManyToCart(entries) {
    if (currentUser) {
      let total = 0
      ;(Array.isArray(entries) ? entries : []).forEach((entry) => {
        const id = Number(entry?.id ?? entry)
        const quantity = Math.max(1, Math.floor(Number(entry?.quantity) || 1))
        commerce.addCartMutation.mutate({ productId: id, quantity })
        total += quantity
      })
      return total
    }
    const quantities = new Map(guestCart.items.map((item) => [item.id, item.quantity]))
    let added = 0
    ;(Array.isArray(entries) ? entries : []).forEach((entry) => {
      const id = Number(entry?.id ?? entry)
      const product = productMap.get(id)
      if (!product || Number(product.stock) <= 0) return
      const next = Math.min(Number(product.stock), (quantities.get(id) || 0) + Math.max(1, Number(entry?.quantity) || 1))
      added += Math.max(0, next - (quantities.get(id) || 0))
      quantities.set(id, next)
    })
    if (added) {
      setCartState({ storedCart: { version: 1, items: [...quantities].map(([id, quantity]) => ({ id, quantity })) } })
      persistGuest()
    }
    return added
  }

  function updateCartQuantity(productId, quantity) {
    const id = Number(productId)
    const nextQuantity = Math.max(0, Math.floor(Number(quantity) || 0))
    if (currentUser) commerce.updateCartMutation.mutate({ productId: id, quantity: nextQuantity })
    else {
      setCartState({ storedCart: { version: 1, items: guestCart.items.map((item) => item.id === id ? { ...item, quantity: nextQuantity } : item).filter((item) => item.quantity > 0) } })
      persistGuest()
    }
  }

  function removeFromCart(productId) {
    const id = Number(productId)
    if (currentUser) commerce.removeCartMutation.mutate(id)
    else {
      setCartState({ storedCart: { version: 1, items: guestCart.items.filter((item) => item.id !== id) } })
      persistGuest()
    }
  }

  function clearCart() {
    if (currentUser) commerce.clearCartMutation.mutate()
    else {
      setCartState({ storedCart: { version: 1, items: [] } })
      persistGuest()
    }
  }

  function toggleWishlist(productId) {
    const id = Number(productId)
    const saved = wishlist.includes(id)
    if (currentUser) {
      ;(saved ? commerce.removeWishlistMutation : commerce.addWishlistMutation).mutate(id)
    } else {
      setCartState({ storedWishlist: saved ? wishlist.filter((item) => item !== id) : [...wishlist, id] })
      persistGuest()
    }
    return !saved
  }

  const profileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.currentUser, user)
      queryClient.setQueryData(queryKeys.user.profile, user)
    },
  })
  const passwordMutation = useMutation({ mutationFn: changePassword, onSuccess: () => clearSession(queryClient) })
  const addressMutation = useMutation({ mutationFn: createAddress, onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses }) })
  const deleteAddressMutation = useMutation({ mutationFn: deleteAddress, onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses }) })

  return {
    cart: guestCart,
    cartLines,
    cartCount,
    cartItemCount,
    subtotal,
    wishlist,
    wishlistProducts,
    wishlistCount: wishlistProducts.length,
    currentUser,
    addToCart,
    addManyToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    signIn,
    signUp,
    signOut,
    updateProfile: profileMutation.mutateAsync,
    updatePassword: (currentPassword, newPassword) => passwordMutation.mutateAsync({ currentPassword, newPassword }),
    addAddress: addressMutation.mutateAsync,
    removeAddress: deleteAddressMutation.mutateAsync,
  }
}

export default useCart



