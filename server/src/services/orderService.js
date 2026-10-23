import prisma from '../lib/prisma.js'
import { env } from '../config/env.js'
import AppError from '../utils/AppError.js'

const orderInclude = {
  items: true,
  address: true,
}

const money = (value) =>
  Math.max(0, Math.round((Number(value) + Number.EPSILON) * 100) / 100)

async function calculateTotals(items, client = prisma) {
  const ids = [...new Set(items.map(({ productId }) => productId))]
  const products = await client.product.findMany({
    where: { id: { in: ids }, active: true },
  })
  const byId = new Map(products.map((product) => [product.id, product]))
  const lines = items.map(({ productId, quantity }) => {
    const product = byId.get(productId)
    if (!product) throw new AppError(`Product ${productId} is unavailable.`, 409)
    if (quantity > product.stock) {
      throw new AppError(
        `Only ${product.stock} item(s) are in stock for product ${productId}.`,
        409,
      )
    }
    return {
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: Number(product.price),
    }
  })
  const subtotal = money(
    lines.reduce((total, item) => total + item.unitPrice * item.quantity, 0),
  )
  const fee = 0
  return {
    items: lines.map((item) => ({
      ...item,
      lineTotal: money(item.unitPrice * item.quantity),
    })),
    subtotal,
    deliveryFee: fee,
    total: money(subtotal + fee),
  }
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

async function resolveShippingAddress(userId, shipping, client = prisma) {
  if (shipping?.addressId) {
    return assertAddress(userId, shipping.addressId, client)
  }
  if (shipping?.address) {
    const { name: _name, ...addressData } = shipping.address
    return client.address.create({
      data: {
        ...addressData,
        label: addressData.label || 'Delivery address',
        userId,
      },
    })
  }
  throw new AppError('Provide a saved address or delivery address details.', 400)
}

export async function previewCheckout(userId, input) {
  const items = await resolveItems(userId, input.items)
  if (input.shipping?.addressId) await assertAddress(userId, input.shipping.addressId)
  const pricing = await calculateTotals(items)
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
    const address = await resolveShippingAddress(userId, input.shipping, transaction)
    const pricing = await calculateTotals(items, transaction)
    const shippingSnapshot = input.shipping?.address?.name
      ? { ...address, name: input.shipping.address.name }
      : address

    for (const item of items) {
      const result = await transaction.product.updateMany({
        where: { id: item.productId, active: true, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      })
      if (!result.count) {
        throw new AppError(`Product ${item.productId} is no longer available in the requested quantity.`, 409)
      }
    }

    const order = await transaction.order.create({
      data: {
        userId,
        addressId: address.id,
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === 'BKASH' ? 'AWAITING_VERIFICATION' : 'UNPAID',
        transactionRef: input.transactionRef || null,
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        total: pricing.total,
        note: input.shipping.note || null,
        shipping: shippingSnapshot,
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

    await transaction.cartItem.deleteMany({
      where: {
        cart: { userId },
        productId: { in: items.map((item) => item.productId) },
      },
    })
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
    return cancelled
  })
}

const adminOrderInclude = {
  ...orderInclude,
  user: {
    select: { id: true, name: true, email: true, phone: true },
  },
}

export async function adminListOrders() {
  return prisma.order.findMany({
    include: adminOrderInclude,
    orderBy: { createdAt: 'desc' },
  })
}

export async function adminGetOrder(id) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: adminOrderInclude,
  })
  if (!order) throw new AppError('Order not found.', 404)
  return order
}
