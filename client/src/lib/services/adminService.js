import { api } from '../api'
import { normalizeProduct } from './catalogService'

async function data(request) {
  const response = await request
  return response.data.data
}

function arrayOrEmpty(value) {
  return Array.isArray(value) ? value : []
}

export async function listAdminProducts() {
  const payload = await data(api.get('/admin/products'))
  return arrayOrEmpty(payload?.products).map(normalizeProduct).filter(Boolean)
}

export const getAdminOrders = () => data(api.get('/admin/orders'))
export const getAdminOrder = (id) => data(api.get(`/admin/orders/${id}`))
export const updateAdminOrderStatus = ({ id, status, note }) =>
  data(api.patch(`/admin/orders/${id}/status`, { status, note }))
export const updateAdminPaymentStatus = ({ id, paymentStatus, note }) =>
  data(api.patch(`/admin/orders/${id}/payment-status`, { paymentStatus, note }))

export const listAdminUsers = (params = {}) => data(api.get('/admin/users', { params }))
export const getAdminUser = (id) => data(api.get(`/admin/users/${id}`))
export const updateAdminUserStatus = ({ id, active }) =>
  data(api.patch(`/admin/users/${id}/status`, { active }))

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


