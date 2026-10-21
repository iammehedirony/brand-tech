import { api } from '../api'

function normalizeOrder(order) {
  if (!order) return null
  const status = order.status?.toLowerCase()
  return {
    ...order,
    date: order.createdAt || order.date,
    total: Number(order.total) || 0,
    subtotal: Number(order.subtotal) || 0,
    deliveryFee: Number(order.deliveryFee) || 0,
    status: status ? status[0].toUpperCase() + status.slice(1).toLowerCase() : order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    pay: { method: order.paymentMethod, status: order.paymentStatus },
    payStatus: order.paymentStatus,
    ship: order.shipping || order.address,
    items: (order.items || []).map((item) => ({
      ...item,
      id: item.productId,
      price: Number(item.unitPrice) || 0,
      lineTotal: Number(item.unitPrice || 0) * (Number(item.quantity) || 0),
    })),
  }
}

export async function previewCheckout(payload) {
  const response = await api.post('/checkout/preview', payload)
  return response.data.data
}

export async function createOrder(payload) {
  const response = await api.post('/orders', payload)
  return normalizeOrder(response.data.data.order)
}

export async function listOrders() {
  const response = await api.get('/orders')
  return (response.data.data.orders || []).map(normalizeOrder)
}

export async function getOrder(id) {
  const response = await api.get(`/orders/${id}`)
  return normalizeOrder(response.data.data.order)
}

export async function cancelOrder(id) {
  const response = await api.post(`/orders/${id}/cancel`)
  return normalizeOrder(response.data.data.order)
}

