export const ORDER_STATUS_STEPS = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
]

export const PAYMENT_METHODS = [
  { id: 'COD', label: 'Cash on delivery', detail: 'Pay when your order arrives' },
  {
    id: 'bKash',
    label: 'bKash',
    detail: 'Send money, then enter the TrxID',
  },
  {
    id: 'Card',
    label: 'Card on delivery',
    detail: 'Pay by card when your order arrives',
  },
]

export const EMPTY_CART = Object.freeze({ version: 1, items: [] })

export function normalizeCart(value) {
  const source = Array.isArray(value) ? value : value?.items
  const quantities = new Map()

  if (Array.isArray(source)) {
    source.forEach((entry) => {
      const id = Number(
        typeof entry === 'object' ? entry.id ?? entry.productId : entry,
      )
      const quantity = Math.max(
        1,
        Math.floor(
          Number(typeof entry === 'object' ? entry.quantity : 1) || 1,
        ),
      )

      if (!Number.isInteger(id) || id <= 0) return
      quantities.set(id, (quantities.get(id) || 0) + quantity)
    })
  }

  return {
    version: 1,
    items: [...quantities.entries()].map(([id, quantity]) => ({
      id,
      quantity,
    })),
  }
}

export function normalizeIds(value) {
  if (!Array.isArray(value)) return []

  return [...new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0))]
}

export function getCouponByCode(db, code) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) return null

  return (
    (db?.coupons || []).find(
      (coupon) =>
        coupon?.active !== false &&
        String(coupon.code || '').trim().toUpperCase() === normalized,
    ) || null
  )
}

export function calculateTotals({
  subtotal,
  coupon,
  settings,
  district = '',
}) {
  const sub = Math.max(0, Number(subtotal) || 0)
  const percent = coupon ? Math.max(0, Number(coupon.percent) || 0) : 0
  const disc = Math.round((sub * percent) / 100)
  const mode = settings?.deliveryMode || 'Free above order amount'
  const freeOver = Number(settings?.freeOver) || 0
  const free =
    mode === 'Free for all orders' ||
    (mode === 'Free above order amount' && sub - disc >= freeOver)
  const known = Boolean(district)
  const charge =
    district === 'Dhaka'
      ? Number(settings?.chargeDhaka) || 0
      : Number(settings?.chargeOther) || 0
  const delivery = free ? 0 : known ? charge : 0

  return {
    sub,
    disc,
    delivery,
    deliveryKnown: known,
    free,
    total: Math.max(0, sub - disc + delivery),
  }
}

export async function hashPassword(password) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error('Secure password hashing is not available in this browser.')
  }

  const bytes = new TextEncoder().encode(`brandtech-demo:${password}`)
  const digest = await subtle.digest('SHA-256', bytes)

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function todayString(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function nextOrderId(orders) {
  return Math.max(0, ...(orders || []).map((order) => Number(order.id) || 0)) + 1
}

export function getUserOrders(db, user) {
  if (!user) return []

  return (db?.orders || [])
    .filter(
      (order) =>
        order.email === user.email ||
        Number(order.userId) === Number(user.id),
    )
    .slice()
    .sort((first, second) => Number(second.id) - Number(first.id))
}

export function findOrder(orders, orderId, contact) {
  const id = Number(String(orderId || '').replace(/[^\d]/g, ''))
  const query = String(contact || '').trim().toLowerCase()
  const digits = query.replace(/[^\d]/g, '')

  if (!id || !query) return null

  return (
    (orders || []).find((order) => {
      if (Number(order.id) !== id) return false

      const email = String(order.email || '').toLowerCase()
      const phone = String(order.ship?.phone || '').replace(/[^\d]/g, '')

      return (
        email === query ||
        (digits.length > 0 && phone.endsWith(digits))
      )
    }) || null
  )
}

export function statusTone(status) {
  if (status === 'Delivered') return 'is-success'
  if (status === 'Cancelled') return 'is-danger'
  if (status === 'Pending') return 'is-warning'
  return 'is-info'
}
