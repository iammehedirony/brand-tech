import prisma from '../lib/prisma.js'
import { env } from '../config/env.js'
import AppError from '../utils/AppError.js'
import { calculatePricing, validateCoupon } from './pricingService.js'

const orderInclude = {
  items: true,
  address: true,
  coupon: true,
  history: { orderBy: { createdAt: 'asc' } },
}

async function resolveItems(userId, items, client = prisma) {
  if (items?.length) return items
  const cart = await client.cart.findUnique({
    where: { userId },
    include: { items: true },
  })
  if (!cart?.items.length) throw new AppError('Your cart is empty.', 400)
  return cart.items.map(({ productId, quantity }) => ({ productId, quantity }))
}

async function assertAddress(userId, addressId, client = prisma) {
  const address = await client.address.findFirst({ where: { id: addressId, userId } })
  if (!address) throw new AppError('Shipping address not found.', 400)
  return address
}

async function resolveCoupon(code, items, userId, client = prisma) {
  if (!code) return null
  return (await validateCoupon(code, items, userId, client)).coupon
}

export async function previewCheckout(userId, input) {
  const items = await resolveItems(userId, input.items)
  if (input.shipping?.addressId) await assertAddress(userId, input.shipping.addressId)
  const coupon = await resolveCoupon(input.couponCode, items, userId)
  const pricing = await calculatePricing(items, coupon, { deliveryFee: input.deliveryFee })
  return {
    pricing,
    shippingAddressId: input.shipping?.addressId || null,
    paymentMethods: [
      { id: 'COD', label: 'Cash on Delivery' },
      {
        id: 'BKASH',
        label: 'Manual bKash',
        accountNumber: env.manualBkashNumber || null,
        instructions: 'Send the exact order amount and submit the bKash TrxID.',
      },
    ],
  }
}

export async function createOrder(userId, input, options = {}) {
  return prisma.$transaction(async (transaction) => {
    if (options.idempotencyKey) {
      const existing = await transaction.idempotencyKey.findUnique({
        where: { userId_key: { userId, key: options.idempotencyKey } },
        include: { order: true },
      })
      if (existing && existing.expiresAt > new Date()) {
        return { order: existing.order, created: false }
      }
      if (existing) {
        await transaction.idempotencyKey.delete({ where: { id: existing.id } })
      }
    }
    const items = await resolveItems(userId, input.items, transaction)
    const address = await assertAddress(userId, input.shipping.addressId, transaction)
    const coupon = await resolveCoupon(input.couponCode, items, userId, transaction)
    const pricing = await calculatePricing(items, coupon, { deliveryFee: input.deliveryFee }, transaction)

    for (const item of items) {
      const result = await transaction.product.updateMany({
        where: { id: item.productId, active: true, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      })
      if (!result.count) {
        throw new AppError(`Product ${item.productId} is no longer available in the requested quantity.`, 409)
      }
    }

    if (coupon) {
      const usage = await transaction.coupon.updateMany({
        where: {
          id: coupon.id,
          active: true,
          ...(coupon.maxUses === null ? {} : { usageCount: { lt: coupon.maxUses } }),
        },
        data: { usageCount: { increment: 1 } },
      })
      if (!usage.count) throw new AppError('Coupon usage limit has been reached.', 409)
    }

    const order = await transaction.order.create({
      data: {
        userId,
        addressId: address.id,
        couponId: coupon?.id || null,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === 'BKASH' ? 'AWAITING_VERIFICATION' : 'UNPAID',
        transactionRef: input.transactionRef || null,
        subtotal: pricing.subtotal,
        discount: pricing.discount,
        deliveryFee: pricing.deliveryFee,
        total: pricing.total,
        note: input.shipping.note || null,
        shipping: address,
        items: {
          create: pricing.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
          })),
        },
        history: { create: { status: 'PENDING', note: 'Order created.' } },
      },
      include: orderInclude,
    })

    if (options.idempotencyKey) {
      await transaction.idempotencyKey.create({
        data: {
          userId,
          key: options.idempotencyKey,
          orderId: order.id,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
    }

    if (!input.items) {
      await transaction.cartItem.deleteMany({
        where: { cart: { userId } },
      })
    }
    return { order, created: true }
  })
}

export async function listOrders(userId) {
  return prisma.order.findMany({ where: { userId }, include: orderInclude, orderBy: { createdAt: 'desc' } })
}

export async function getOrder(userId, id) {
  const order = await prisma.order.findFirst({ where: { id, userId }, include: orderInclude })
  if (!order) throw new AppError('Order not found.', 404)
  return order
}

export async function cancelOrder(userId, id) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.order.findFirst({ where: { id, userId }, include: { items: true } })
    if (!order) throw new AppError('Order not found.', 404)
    if (!['PENDING', 'PROCESSING'].includes(order.status)) {
      throw new AppError('This order cannot be cancelled.', 409)
    }
    for (const item of order.items) {
      await transaction.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } })
    }
    const cancelled = await transaction.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED', history: { create: { status: 'CANCELLED', note: 'Cancelled by customer.' } } },
      include: orderInclude,
    })
    if (order.couponId) await transaction.coupon.update({ where: { id: order.couponId }, data: { usageCount: { decrement: 1 } } })
    return cancelled
  })
}

export async function adminListOrders() {
  return prisma.order.findMany({ include: orderInclude, orderBy: { createdAt: 'desc' } })
}

export async function adminGetOrder(id) {
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude })
  if (!order) throw new AppError('Order not found.', 404)
  return order
}
