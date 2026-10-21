import prisma from '../lib/prisma.js'
import { getPaginationMeta } from '../utils/pagination.js'

const completedStatuses = ['DELIVERED']

function dateWhere({ from, to, status } = {}) {
  const where = {}
  if (from || to) {
    where.createdAt = {}
    if (from) where.createdAt.gte = from
    if (to) {
      const inclusiveTo = new Date(to)
      inclusiveTo.setHours(23, 59, 59, 999)
      where.createdAt.lte = inclusiveTo
    }
  }
  if (status) where.status = status
  return where
}

function amount(value) {
  return Number(value || 0)
}

export async function dashboardSummary() {
  const [orders, customers, products, coupons] = await Promise.all([
    prisma.order.findMany({
      select: { status: true, total: true, discount: true, couponId: true },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count({ where: { active: true } }),
    prisma.coupon.findMany({
      select: { id: true, code: true, usageCount: true },
      orderBy: { usageCount: 'desc' },
      take: 10,
    }),
  ])
  const statusBreakdown = Object.fromEntries(
    ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
      .map((status) => [status, orders.filter((order) => order.status === status).length]),
  )
  const revenueOrders = orders.filter(({ status }) => completedStatuses.includes(status))
  return {
    sales: {
      revenue: revenueOrders.reduce((total, order) => total + amount(order.total), 0),
      orders: revenueOrders.length,
      discounts: revenueOrders.reduce((total, order) => total + amount(order.discount), 0),
    },
    orders: { total: orders.length, statusBreakdown },
    customers: { total: customers },
    products: { active: products },
    couponUsage: coupons,
  }
}

export async function salesReport(query) {
  const orders = await prisma.order.findMany({
    where: { ...dateWhere(query), status: { in: completedStatuses } },
    select: { createdAt: true, total: true, subtotal: true, discount: true, deliveryFee: true },
    orderBy: { createdAt: 'asc' },
  })
  const byDate = new Map()
  for (const order of orders) {
    const key = order.createdAt.toISOString().slice(0, 10)
    const current = byDate.get(key) || { date: key, orders: 0, revenue: 0, subtotal: 0, discount: 0, deliveryFee: 0 }
    current.orders += 1
    current.revenue += amount(order.total)
    current.subtotal += amount(order.subtotal)
    current.discount += amount(order.discount)
    current.deliveryFee += amount(order.deliveryFee)
    byDate.set(key, current)
  }
  return { totals: [...byDate.values()].reduce((total, row) => ({
    orders: total.orders + row.orders,
    revenue: total.revenue + row.revenue,
    subtotal: total.subtotal + row.subtotal,
    discount: total.discount + row.discount,
    deliveryFee: total.deliveryFee + row.deliveryFee,
  }), { orders: 0, revenue: 0, subtotal: 0, discount: 0, deliveryFee: 0 }), daily: [...byDate.values()] }
}

export async function ordersReport(query) {
  const where = dateWhere(query)
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        paymentMethod: true,
        total: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: query.skip,
      take: query.limit,
    }),
    prisma.order.count({ where }),
  ])
  return { orders, meta: getPaginationMeta({ page: query.page, limit: query.limit, total }) }
}

export async function productsReport(query) {
  const items = await prisma.orderItem.findMany({
    where: { order: { ...dateWhere(query), status: { in: completedStatuses } } },
    select: { productId: true, name: true, unitPrice: true, quantity: true },
  })
  const aggregate = new Map()
  for (const item of items) {
    const current = aggregate.get(item.productId) || {
      productId: item.productId,
      name: item.name,
      unitsSold: 0,
      revenue: 0,
    }
    current.unitsSold += item.quantity
    current.revenue += amount(item.unitPrice) * item.quantity
    aggregate.set(item.productId, current)
  }
  return {
    products: [...aggregate.values()].sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue),
  }
}

export async function lowStockProducts(query) {
  const where = { active: true, stock: { lte: query.threshold } }
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: { id: true, name: true, code: true, stock: true, price: true, active: true },
      orderBy: { stock: 'asc' },
      skip: query.skip,
      take: query.limit,
    }),
    prisma.product.count({ where }),
  ])
  return {
    products: products.map((product) => ({ ...product, price: amount(product.price) })),
    meta: getPaginationMeta({ page: query.page, limit: query.limit, total }),
  }
}
