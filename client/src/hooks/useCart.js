import { useMemo } from 'react'
import { useCatalogQuery } from './queries/useCatalogQuery'
import { getSellingPrice, getStoreProducts } from '../lib/catalog'
import {
  calculateTotals,
  getCouponByCode,
  nextOrderId,
  normalizeCart,
  normalizeIds,
  todayString,
} from '../lib/commerce'
import { useAuth } from './queries/useAuth'
import { useAuthMutations } from './mutations/useAuthMutations'
import { useCartStore } from '../store/useCartStore'

export function useCart() {
  const { db } = useCatalogQuery()
  const { currentUser } = useAuth()
  const { signIn, signUp, signOut } = useAuthMutations()
  const {
    storedCart,
    storedWishlist,
    storedCompare,
  } = useCartStore()
  const setCartState = useCartStore.setState
  const cart = useMemo(() => normalizeCart(storedCart), [storedCart])
  const wishlist = useMemo(() => normalizeIds(storedWishlist), [storedWishlist])
  const compare = useMemo(() => normalizeIds(storedCompare), [storedCompare])
  const products = useMemo(() => getStoreProducts(db), [db])
  const productMap = useMemo(
    () => new Map(products.map((product) => [Number(product.id), product])),
    [products],
  )
  const cartLines = useMemo(
    () =>
      cart.items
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
    [cart.items, db.settings, productMap],
  )
  const cartCount = cartLines.reduce((total, line) => total + line.quantity, 0)
  const subtotal = cartLines.reduce((total, line) => total + line.lineTotal, 0)
  const wishlistProducts = useMemo(
    () => wishlist.map((id) => productMap.get(id)).filter(Boolean),
    [productMap, wishlist],
  )
  const compareProducts = useMemo(
    () => compare.map((id) => productMap.get(id)).filter(Boolean),
    [compare, productMap],
  )

  const addToCart = (productId, quantity = 1) => {
    const id = Number(productId)
    const product = productMap.get(id)
    const stock = Math.max(0, Number(product?.stock) || 0)
    if (!product || stock <= 0) return false
    const existing = cart.items.find((item) => item.id === id)
    if ((existing?.quantity || 0) >= stock) return false
    const amount = Math.max(1, Math.floor(Number(quantity) || 1))
    const nextQuantity = Math.min(stock, (existing?.quantity || 0) + amount)
    const items = existing
      ? cart.items.map((item) =>
          item.id === id ? { ...item, quantity: nextQuantity } : item,
        )
      : [...cart.items, { id, quantity: nextQuantity }]
    setCartState({ storedCart: { version: 1, items } })
    return true
  }
  const addManyToCart = (entries) => {
    const quantities = new Map(cart.items.map((item) => [item.id, item.quantity]))
    let added = 0
    ;(Array.isArray(entries) ? entries : []).forEach((entry) => {
      const id = Number(entry?.id ?? entry)
      const product = productMap.get(id)
      const stock = Math.max(0, Number(product?.stock) || 0)
      if (!product || stock <= 0) return
      const current = quantities.get(id) || 0
      const amount = Math.max(1, Math.floor(Number(entry?.quantity) || 1))
      const next = Math.min(stock, current + amount)
      if (next > current) {
        quantities.set(id, next)
        added += next - current
      }
    })
    if (added) {
      setCartState({
        storedCart: {
          version: 1,
          items: [...quantities].map(([id, quantity]) => ({ id, quantity })),
        },
      })
    }
    return added
  }
  const updateCartQuantity = (productId, quantity) => {
    const id = Number(productId)
    const stock = Math.max(0, Number(productMap.get(id)?.stock) || 0)
    const nextQuantity = Math.min(stock, Math.max(0, Math.floor(Number(quantity) || 0)))
    setCartState({
      storedCart: {
        version: 1,
        items: cart.items
          .map((item) => (item.id === id ? { ...item, quantity: nextQuantity } : item))
          .filter((item) => item.quantity > 0),
      },
    })
  }
  const removeFromCart = (productId) =>
    setCartState({
      storedCart: { version: 1, items: cart.items.filter((item) => item.id !== Number(productId)) },
    })
  const clearCart = () => setCartState({ storedCart: { version: 1, items: [] } })
  const toggleWishlist = (productId) => {
    const id = Number(productId)
    const next = wishlist.includes(id)
      ? wishlist.filter((item) => item !== id)
      : [...wishlist, id]
    setCartState({ storedWishlist: next })
    return !wishlist.includes(id)
  }
  const toggleCompare = (productId) => {
    const id = Number(productId)
    if (compare.includes(id)) {
      setCartState({ storedCompare: compare.filter((item) => item !== id) })
      return 'removed'
    }
    if (compare.length >= 4) return 'full'
    setCartState({ storedCompare: [...compare, id] })
    return 'added'
  }
  const unavailable = (message) => () => {
    if (!currentUser) throw new Error('Sign in to continue.')
    throw new Error(message)
  }
  const createOrder = ({ ship, payMethod = 'COD', trx = '', coupon = null, note = '' }) => {
    if (!currentUser) throw new Error('Sign in to place your order.')
    if (!cartLines.length) throw new Error('Your cart is empty.')
    const outOfStock = cartLines.find(
      (line) => line.stock <= 0 || line.requestedQuantity > line.stock,
    )
    if (outOfStock) throw new Error(`${outOfStock.product.name} no longer has enough stock.`)
    const totals = calculateTotals({
      subtotal,
      coupon: coupon || getCouponByCode(db, coupon?.code),
      settings: db.settings,
      district: ship?.district,
    })
    const order = {
      id: nextOrderId(db.orders),
      userId: currentUser.id,
      customer: currentUser.name,
      email: currentUser.email,
      items: cartLines.map((line) => ({
        id: line.id,
        name: line.product.name,
        price: line.price,
        quantity: line.quantity,
      })),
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
  }

  return {
    cart, cartLines, cartCount, subtotal, wishlist, wishlistProducts,
    wishlistCount: wishlistProducts.length, compare, compareProducts, currentUser,
    addToCart, addManyToCart, updateCartQuantity, removeFromCart, clearCart,
    toggleWishlist, toggleCompare, signIn, signUp, signOut,
    updateProfile: unavailable('Profile update API is not configured yet.'),
    updatePassword: unavailable('Password update API is not configured yet.'),
    addAddress: unavailable('Address API is not configured yet.'),
    removeAddress: unavailable('Address API is not configured yet.'),
    createOrder,
  }
}

export default useCart
