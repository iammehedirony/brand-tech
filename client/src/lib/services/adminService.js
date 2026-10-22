import { api } from '../api'
import { normalizeProduct } from './catalogService'

async function data(request) {
  const response = await request
  return response.data.data
}

function arrayOrEmpty(value) {
  return Array.isArray(value) ? value : []
}

const PAYMENT_LABELS = {
  UNPAID: 'Unpaid',
  AWAITING_VERIFICATION: 'Awaiting verification',
  PAID: 'Paid',
}

const PAYMENT_METHOD_LABELS = {
  COD: 'Cash on Delivery',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  CARD: 'Card',
}

function titleCase(value) {
  const text = String(value || '').toLowerCase()
  return text ? text[0].toUpperCase() + text.slice(1) : text
}

export function normalizeAdminOrder(order) {
  if (!order) return null
  const shipping =
    order.shipping && typeof order.shipping === 'object'
      ? order.shipping
      : order.address && typeof order.address === 'object'
        ? order.address
        : {}
  const paymentStatus = PAYMENT_LABELS[order.paymentStatus] || order.paymentStatus
  const paymentMethod =
    PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod
  return {
    ...order,
    date: order.createdAt || order.date,
    customer: order.user?.name || shipping.name || 'Customer',
    email: order.user?.email || shipping.email || '',
    phone: order.user?.phone || shipping.phone || '',
    status: titleCase(order.status),
    payStatus: paymentStatus,
    pay: {
      method: paymentMethod,
      methodRaw: order.paymentMethod,
      status: paymentStatus,
      trx: order.transactionRef || '',
    },
    sub: Number(order.subtotal) || 0,
    delivery: Number(order.deliveryFee) || 0,
    total: Number(order.total) || 0,
    ship: shipping,
    items: arrayOrEmpty(order.items).map((item) => ({
      ...item,
      price: Number(item.unitPrice) || 0,
      quantity: Number(item.quantity) || 0,
      lineTotal: (Number(item.unitPrice) || 0) * (Number(item.quantity) || 0),
    })),
  }
}

export async function listAdminProducts() {
  const payload = await data(api.get('/admin/products'))
  return arrayOrEmpty(payload?.products).map(normalizeProduct).filter(Boolean)
}

export async function listAdminOrders() {
  const payload = await data(api.get('/admin/orders'))
  return arrayOrEmpty(payload?.orders).map(normalizeAdminOrder).filter(Boolean)
}

export async function getAdminOrders() {
  return listAdminOrders()
}

export async function getAdminOrder(id) {
  const payload = await data(api.get(`/admin/orders/${id}`))
  return normalizeAdminOrder(payload?.order)
}

export const updateAdminOrderStatus = ({ id, status, note }) =>
  data(api.patch(`/admin/orders/${id}/status`, { status, note }))
export const updateAdminPaymentStatus = ({ id, paymentStatus, note }) =>
  data(api.patch(`/admin/orders/${id}/payment-status`, { paymentStatus, note }))

export async function listAdminUsers(params = {}) {
  const payload = await data(api.get('/admin/users', { params }))
  return { users: arrayOrEmpty(payload?.users) }
}

export const getAdminUser = (id) => data(api.get(`/admin/users/${id}`))
export const createAdminUser = (payload) => data(api.post('/admin/users', payload))
export const updateAdminUser = ({ id, ...payload }) =>
  data(api.patch(`/admin/users/${id}`, payload))
export const deleteAdminUser = (id) => data(api.delete(`/admin/users/${id}`))
export const updateAdminUserStatus = ({ id, active }) =>
  data(api.patch(`/admin/users/${id}/status`, { active }))

export async function listAdminTags() {
  const payload = await data(api.get('/admin/tags'))
  return arrayOrEmpty(payload?.tags)
}

export const createAdminTag = (payload) => data(api.post('/admin/tags', payload))
export const updateAdminTag = ({ id, ...payload }) =>
  data(api.patch(`/admin/tags/${id}`, payload))
export const deleteAdminTag = (id) => data(api.delete(`/admin/tags/${id}`))
export const updateAdminTagStatus = ({ id, active }) =>
  data(api.patch(`/admin/tags/${id}/status`, { active }))

function toFormData(payload) {
  const formData = new FormData()
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, String(value))
  })
  return formData
}

export const createAdminProduct = (formData) => data(api.post('/admin/products', formData))
export const updateAdminProduct = ({ id, formData, ...payload }) =>
  data(api.patch(`/admin/products/${id}`, formData || toFormData(payload)))
export const deleteAdminProduct = (id) => data(api.delete(`/admin/products/${id}`))
export const updateAdminProductStatus = ({ id, active }) =>
  data(api.patch(`/admin/products/${id}/status`, { active }))

export const createAdminCategory = (formData) => data(api.post('/admin/categories', formData))
export const updateAdminCategory = ({ id, formData, ...payload }) =>
  data(api.patch(`/admin/categories/${id}`, formData || toFormData(payload)))
export const deleteAdminCategory = (id) => data(api.delete(`/admin/categories/${id}`))
export const createAdminBrand = (formData) => data(api.post('/admin/brands', formData))
export const updateAdminBrand = ({ id, formData, ...payload }) =>
  data(api.patch(`/admin/brands/${id}`, formData || toFormData(payload)))
export const deleteAdminBrand = (id) => data(api.delete(`/admin/brands/${id}`))

export async function createAdminBanner({ file, ...payload }) {
  validateBannerFile(file)
  const formData = new FormData()
  formData.append('image', file)
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, String(value))
  })
  return data(api.post('/admin/banners', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }))
}

export async function updateAdminBanner({ id, file, ...payload }) {
  if (file) validateBannerFile(file)
  const formData = new FormData()
  if (file) formData.append('image', file)
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) formData.append(key, String(value))
  })
  return data(api.patch(`/admin/banners/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }))
}

function validateBannerFile(file) {
  if (!file) {
    throw new Error('A banner image is required.')
  }
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
  if (!allowedTypes.has(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Banner images must be JPG, PNG, WebP or AVIF files up to 5 MB.')
  }
}
export const deleteAdminBanner = (id) => data(api.delete(`/admin/banners/${id}`))


