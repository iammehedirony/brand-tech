import { useMemo } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCatalogQuery } from './queries/useCatalogQuery'
import { useAuth } from './queries/useAuth'
import { useAuthMutations, clearSession } from './mutations/useAuthMutations'
import { useCommerceMutations, useCommerceQueries } from './queries/useCommerceResources'
import { getSellingPrice, getStoreProducts } from '../lib/catalog'
import { calculateTotals, getCouponByCode, nextOrderId, normalizeCart, normalizeIds, todayString } from '../lib/commerce'
import { useCartStore } from '../store/useCartStore'
import { changePassword, createAddress, deleteAddress, updateProfile } from '../lib/services/userService'
import { queryKeys } from '../lib/query/queryKeys'

export function useCart() {
  const { db } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { signIn, signUp, signOut } = useAuthMutations()
  const queryClient = useQueryClient()
  const { cartQuery, wishlistQuery, compareQuery } = useCommerceQueries(Boolean(currentUser))
  const commerce = useCommerceMutations()
  const { storedCart, storedWishlist, storedCompare, persist } = useCartStore()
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
  const compare = currentUser
    ? (compareQuery.data || []).map((product) => Number(product.id))
    : normalizeIds(storedCompare)
  const guestCartLines = useMemo(
    () =>
      guestCart.items
        .map((item) => {
          const product = productMap.get(item.id)
          if (!product) return null
          const stock = Math.max(0, Number(product.stock) || 0)
          const quantity = stock > 0 ? Math.min(item.quantity, stock) : item.quantity
          const price = getSellingPrice(product, db.settings)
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
    [db.settings, guestCart.items, productMap],
  )
  const cartLines = currentUser ? cartQuery.data?.items || [] : guestCartLines
  const cartCount = currentUser
    ? Number(cartQuery.data?.itemCount) || 0
    : cartLines.reduce((total, line) => total + line.quantity, 0)
  const subtotal = currentUser
    ? Number(cartQuery.data?.subtotal) || 0
    : cartLines.reduce((total, line) => total + line.lineTotal, 0)
  const wishlistProducts = currentUser
    ? wishlistQuery.data || []
    : wishlist.map((id) => productMap.get(id)).filter(Boolean)
  const compareProducts = currentUser
    ? compareQuery.data || []
    : compare.map((id) => productMap.get(id)).filter(Boolean)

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

  function toggleCompare(productId) {
    const id = Number(productId)
    if (compare.includes(id)) {
      if (currentUser) commerce.removeCompareMutation.mutate(id)
      else {
        setCartState({ storedCompare: compare.filter((item) => item !== id) })
        persistGuest()
      }
      return 'removed'
    }
    if (compare.length >= 4) return 'full'
    if (currentUser) commerce.addCompareMutation.mutate(id)
    else {
      setCartState({ storedCompare: [...compare, id] })
      persistGuest()
    }
    return 'added'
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
    subtotal,
    wishlist,
    wishlistProducts,
    wishlistCount: wishlistProducts.length,
    compare,
    compareProducts,
    currentUser,
    addToCart,
    addManyToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    toggleCompare,
    signIn,
    signUp,
    signOut,
    updateProfile: profileMutation.mutateAsync,
    updatePassword: (currentPassword, newPassword) => passwordMutation.mutateAsync({ currentPassword, newPassword }),
    addAddress: addressMutation.mutateAsync,
    removeAddress: deleteAddressMutation.mutateAsync,
    createOrder: ({ ship, payMethod = 'COD', trx = '', coupon = null, note = '' }) => {
      if (!currentUser) throw new Error('Sign in to place your order.')
      if (!cartLines.length) throw new Error('Your cart is empty.')
      const outOfStock = cartLines.find((line) => line.stock <= 0 || line.requestedQuantity > line.stock)
      if (outOfStock) throw new Error(`${outOfStock.product.name} no longer has enough stock.`)
      const totals = calculateTotals({ subtotal, coupon: coupon || getCouponByCode(db, ''), settings: db.settings, district: ship?.district })
      const order = {
        id: nextOrderId(db.orders),
        userId: currentUser.id,
        customer: currentUser.name,
        email: currentUser.email,
        items: cartLines.map((line) => ({ id: line.id, name: line.product.name, price: line.price, quantity: line.quantity })),
        ...totals,
        coupon: coupon?.code || '',
        status: 'Pending',
        payStatus: payMethod === 'bKash' ? 'Awaiting verification' : 'Unpaid',
        date: todayString(),
        ship,
        pay: { method: payMethod, trx },
        history: [{ s: 'Pending', t: Date.now(), by: currentUser.name }],
        note,
      }
      clearCart()
      return order
    },
    calculateTotals: (coupon, district) => calculateTotals({ subtotal, coupon: coupon || getCouponByCode(db, ''), settings: db.settings, district }),
  }
}

export default useCart
