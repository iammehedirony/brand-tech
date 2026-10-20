import { useCallback, useMemo, useState } from 'react'
import { useDb } from '../hooks/useDb'
import { getSellingPrice, getStoreProducts } from '../lib/catalog'
import {
  calculateTotals,
  hashPassword,
  nextOrderId,
  normalizeCart,
  normalizeIds,
  todayString,
} from '../lib/commerce'
import { CommerceContext } from './commerceContextObject'

const EMPTY_CART = Object.freeze({ version: 1, items: [] })
const EMPTY_LIST = Object.freeze([])

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

export function CommerceProvider({ children }) {
  const { db } = useDb()
  const [storedCart, setStoredCart] = useState(EMPTY_CART)
  const [storedWishlist, setStoredWishlist] = useState(EMPTY_LIST)
  const [storedCompare, setStoredCompare] = useState(EMPTY_LIST)
  const [storedSession, setStoredSession] = useState(null)

  const cart = useMemo(() => normalizeCart(storedCart), [storedCart])
  const wishlist = useMemo(
    () => normalizeIds(storedWishlist),
    [storedWishlist],
  )
  const compare = useMemo(() => normalizeIds(storedCompare), [storedCompare])
  const products = useMemo(() => getStoreProducts(db), [db])
  const productMap = useMemo(
    () => new Map(products.map((product) => [Number(product.id), product])),
    [products],
  )

  const sessionUserId = Number(storedSession?.userId ?? storedSession)
  const currentUser =
    db.users?.find(
      (user) =>
        Number(user.id) === sessionUserId && user.active !== false,
    ) || null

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

  const cartCount = cartLines.reduce(
    (total, line) => total + line.quantity,
    0,
  )
  const subtotal = cartLines.reduce(
    (total, line) => total + line.lineTotal,
    0,
  )
  const wishlistProducts = useMemo(
    () => wishlist.map((id) => productMap.get(id)).filter(Boolean),
    [productMap, wishlist],
  )
  const compareProducts = useMemo(
    () => compare.map((id) => productMap.get(id)).filter(Boolean),
    [compare, productMap],
  )

  const addToCart = useCallback(
    (productId, quantity = 1) => {
      const id = Number(productId)
      const product = productMap.get(id)
      const stock = Math.max(0, Number(product?.stock) || 0)
      if (!product || stock <= 0) return false

      const existing = cart.items.find((item) => item.id === id)
      if ((existing?.quantity || 0) >= stock) return false

      const amount = Math.max(1, Math.floor(Number(quantity) || 1))
      const nextQuantity = Math.min(
        stock,
        (existing?.quantity || 0) + amount,
      )
      const items = existing
        ? cart.items.map((item) =>
            item.id === id ? { ...item, quantity: nextQuantity } : item,
          )
        : [...cart.items, { id, quantity: nextQuantity }]

      setStoredCart({ version: 1, items })
      return true
    },
    [cart.items, productMap, setStoredCart],
  )

  const addManyToCart = useCallback(
    (entries) => {
      const quantities = new Map(
        cart.items.map((item) => [item.id, item.quantity]),
      )
      let added = 0
      const list = Array.isArray(entries) ? entries : []

      list.forEach((entry) => {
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

      if (!added) return 0

      setStoredCart({
        version: 1,
        items: [...quantities.entries()].map(([id, quantity]) => ({
          id,
          quantity,
        })),
      })
      return added
    },
    [cart.items, productMap, setStoredCart],
  )

  const updateCartQuantity = useCallback(
    (productId, quantity) => {
      const id = Number(productId)
      const product = productMap.get(id)
      const stock = Math.max(0, Number(product?.stock) || 0)
      const nextQuantity = Math.min(
        stock,
        Math.max(0, Math.floor(Number(quantity) || 0)),
      )
      const items = cart.items
        .map((item) =>
          item.id === id ? { ...item, quantity: nextQuantity } : item,
        )
        .filter((item) => item.quantity > 0)

      setStoredCart({ version: 1, items })
    },
    [cart.items, productMap, setStoredCart],
  )

  const removeFromCart = useCallback(
    (productId) => {
      const id = Number(productId)
      setStoredCart({
        version: 1,
        items: cart.items.filter((item) => item.id !== id),
      })
    },
    [cart.items, setStoredCart],
  )

  const clearCart = useCallback(() => {
    setStoredCart({ version: 1, items: [] })
  }, [setStoredCart])

  const toggleWishlist = useCallback(
    (productId) => {
      const id = Number(productId)
      const saved = wishlist.includes(id)
      setStoredWishlist(
        saved ? wishlist.filter((item) => item !== id) : [...wishlist, id],
      )
      return !saved
    },
    [setStoredWishlist, wishlist],
  )

  const toggleCompare = useCallback(
    (productId) => {
      const id = Number(productId)
      if (compare.includes(id)) {
        setStoredCompare(compare.filter((item) => item !== id))
        return 'removed'
      }
      if (compare.length >= 4) return 'full'

      setStoredCompare([...compare, id])
      return 'added'
    },
    [compare, setStoredCompare],
  )

  const signIn = useCallback(
    async (email, password) => {
      const normalizedEmail = normalizeEmail(email)
      const user = db.users?.find(
        (item) =>
          normalizeEmail(item.email) === normalizedEmail &&
          item.active !== false,
      )

      if (!user) throw new Error('No active account matches that email.')

      const passwordHash = await hashPassword(password)
      if (passwordHash !== user.passwordHash) {
        throw new Error('The password you entered is incorrect.')
      }

      setStoredSession({ userId: user.id })
      return user
    },
    [db.users, setStoredSession],
  )

  const signUp = useCallback(
    async ({ name, email, password }) => {
      const normalizedName = String(name || '').trim()
      const normalizedEmail = normalizeEmail(email)
      const normalizedPassword = String(password || '')

      if (normalizedName.length < 2) {
        throw new Error('Enter your full name.')
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('Enter a valid email address.')
      }
      if (normalizedPassword.length < 6) {
        throw new Error('Use a password with at least 6 characters.')
      }
      if (
        db.users?.some(
          (item) => normalizeEmail(item.email) === normalizedEmail,
        )
      ) {
        throw new Error('An account with that email already exists.')
      }

      throw new Error('Account creation is unavailable in the static demo.')
    },
    [db.users],
  )

  const signOut = useCallback(() => {
    setStoredSession(null)
  }, [setStoredSession])

  const updateProfile = useCallback(
    () => {
      if (!currentUser) throw new Error('Sign in to update your profile.')

      throw new Error('Profile changes are unavailable in the static demo.')
    },
    [currentUser],
  )

  const updatePassword = useCallback(
    async (currentPassword, nextPassword) => {
      if (!currentUser) throw new Error('Sign in to change your password.')
      if (String(nextPassword || '').length < 6) {
        throw new Error('Use a new password with at least 6 characters.')
      }

      const currentHash = await hashPassword(currentPassword)
      if (currentHash !== currentUser.passwordHash) {
        throw new Error('Your current password is incorrect.')
      }

      await hashPassword(nextPassword)
      throw new Error('Password changes are unavailable in the static demo.')
    },
    [currentUser],
  )

  const addAddress = useCallback(
    () => {
      if (!currentUser) throw new Error('Sign in to save an address.')
      throw new Error('Address changes are unavailable in the static demo.')
    },
    [currentUser],
  )

  const removeAddress = useCallback(
    () => {
      if (!currentUser) throw new Error('Sign in to update your addresses.')
      throw new Error('Address changes are unavailable in the static demo.')
    },
    [currentUser],
  )

  const createOrder = useCallback(
    ({ ship, payMethod = 'COD', trx = '', coupon = null, note = '' }) => {
      if (!currentUser) throw new Error('Sign in to place your order.')
      if (!cartLines.length) throw new Error('Your cart is empty.')

      const unavailable = cartLines.find(
        (line) => line.stock <= 0 || line.requestedQuantity > line.stock,
      )
      if (unavailable) {
        throw new Error(
          `${unavailable.product.name} no longer has enough stock.`,
        )
      }

      const items = cartLines.map((line) => ({
        id: line.id,
        name: line.product.name,
        price: line.price,
        quantity: line.quantity,
      }))
      const totals = calculateTotals({
        subtotal,
        coupon,
        settings: db.settings,
        district: ship?.district,
      })
      const order = {
        id: nextOrderId(db.orders),
        userId: currentUser.id,
        customer: currentUser.name,
        email: currentUser.email,
        items,
        sub: totals.sub,
        disc: totals.disc,
        delivery: totals.delivery,
        total: totals.total,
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
    [cartLines, clearCart, currentUser, db.orders, db.settings, subtotal],
  )

  const value = useMemo(
    () => ({
      cart,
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
      updateProfile,
      updatePassword,
      addAddress,
      removeAddress,
      createOrder,
    }),
    [
      addAddress,
      addManyToCart,
      addToCart,
      cart,
      cartCount,
      cartLines,
      clearCart,
      compare,
      compareProducts,
      createOrder,
      currentUser,
      removeAddress,
      removeFromCart,
      signIn,
      signOut,
      signUp,
      subtotal,
      toggleCompare,
      toggleWishlist,
      updateCartQuantity,
      updatePassword,
      updateProfile,
      wishlist,
      wishlistProducts,
    ],
  )

  return (
    <CommerceContext.Provider value={value}>
      {children}
    </CommerceContext.Provider>
  )
}

export default CommerceProvider
