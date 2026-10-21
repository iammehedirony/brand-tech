import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'

const now = () => new Date()
const money = (value) => Math.max(0, Math.round((Number(value) + Number.EPSILON) * 100) / 100)

function activeOffer(offer, at = now()) {
  return offer.active && offer.startsAt <= at && offer.endsAt >= at
}

export function calculateSubtotal(items) {
  return money(items.reduce((total, item) => total + item.unitPrice * item.quantity, 0))
}

export function calculateDiscount(subtotal, items, coupon = null) {
  const offerDiscount = items.reduce((total, item) => {
    const offers = [
      ...(item.product.offers || []).map(({ offer }) => offer),
      ...(item.product.category?.offers || []).map(({ offer }) => offer),
    ].filter(activeOffer)
    const best = offers.reduce((maximum, offer) => Math.max(
      maximum,
      offer.percentOff ? item.unitPrice * item.quantity * Number(offer.percentOff) / 100 : Number(offer.amountOff || 0),
    ), 0)
    return total + best
  }, 0)
  const couponDiscount = coupon
    ? coupon.percentOff
      ? subtotal * Number(coupon.percentOff) / 100
      : Number(coupon.amountOff || 0)
    : 0
  return money(Math.min(subtotal, offerDiscount + couponDiscount))
}

export function calculateDeliveryFee(subtotal, { deliveryFee = 0, freeDeliveryMinimum = null } = {}) {
  if (freeDeliveryMinimum !== null && subtotal >= Number(freeDeliveryMinimum)) return 0
  return money(deliveryFee)
}

export function calculateOrderTotal({ subtotal, discount, deliveryFee }) {
  return money(Math.max(0, subtotal - discount + deliveryFee))
}

export async function loadPricingItems(items, client = prisma, { lockStock = false } = {}) {
  const ids = [...new Set(items.map(({ productId }) => productId))]
  const products = await client.product.findMany({
    where: { id: { in: ids }, active: true },
    include: {
      category: { include: { offers: { include: { offer: true } } } },
      offers: { include: { offer: true } },
    },
  })
  const byId = new Map(products.map((product) => [product.id, product]))
  const lines = items.map(({ productId, quantity }) => {
    const product = byId.get(productId)
    if (!product) throw new AppError(`Product ${productId} is unavailable.`, 409)
    if (quantity > product.stock) throw new AppError(`Only ${product.stock} item(s) are in stock for product ${productId}.`, 409)
    return { product, quantity, unitPrice: Number(product.price) }
  })
  return lines
}

export async function calculatePricing(items, coupon = null, delivery = {}, client = prisma) {
  const lines = await loadPricingItems(items, client)
  const subtotal = calculateSubtotal(lines)
  if (coupon && subtotal < Number(coupon.minOrderValue)) {
    throw new AppError(`Minimum order value for this coupon is ${coupon.minOrderValue}.`, 400)
  }
  const discount = calculateDiscount(subtotal, lines, coupon)
  const deliveryFee = calculateDeliveryFee(subtotal, delivery)
  return {
    items: lines.map(({ product, quantity, unitPrice }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice,
      lineTotal: money(unitPrice * quantity),
    })),
    subtotal,
    discount,
    deliveryFee,
    total: calculateOrderTotal({ subtotal, discount, deliveryFee }),
  }
}

export async function validateCoupon(code, items, userId = null, client = prisma) {
  const coupon = await client.coupon.findUnique({ where: { code: code.toUpperCase() } })
  if (!coupon || !coupon.active) throw new AppError('Coupon is invalid or inactive.', 400)
  const at = now()
  if ((coupon.startsAt && coupon.startsAt > at) || (coupon.endsAt && coupon.endsAt < at)) {
    throw new AppError('Coupon is not currently valid.', 400)
  }
  if (coupon.maxUses !== null && coupon.usageCount >= coupon.maxUses) {
    throw new AppError('Coupon usage limit has been reached.', 400)
  }
  if (userId && coupon.perUserLimit !== null) {
    const used = await client.order.count({ where: { userId, couponId: coupon.id } })
    if (used >= coupon.perUserLimit) throw new AppError('You have reached this coupon usage limit.', 400)
  }
  const pricing = await calculatePricing(items, coupon, {}, client)
  return { coupon: { ...coupon, percentOff: coupon.percentOff === null ? null : Number(coupon.percentOff), amountOff: coupon.amountOff === null ? null : Number(coupon.amountOff) }, pricing }
}
