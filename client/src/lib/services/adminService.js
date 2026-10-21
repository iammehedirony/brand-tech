import { api } from '../api'

async function data(request) {
  const response = await request
  return response.data.data
}

export const getAdminSummary = () => data(api.get('/admin/dashboard/summary'))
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

export const createAdminProduct = (payload) => data(api.post('/admin/products', payload))
export const updateAdminProduct = ({ id, ...payload }) =>
  data(api.patch(`/admin/products/${id}`, payload))
export const deleteAdminProduct = (id) => data(api.delete(`/admin/products/${id}`))
export const updateAdminProductStatus = ({ id, active }) =>
  data(api.patch(`/admin/products/${id}/status`, { active }))

export const createAdminCategory = (payload) => data(api.post('/admin/categories', payload))
export const updateAdminCategory = ({ id, ...payload }) =>
  data(api.patch(`/admin/categories/${id}`, payload))
export const deleteAdminCategory = (id) => data(api.delete(`/admin/categories/${id}`))
export const createAdminBrand = (payload) => data(api.post('/admin/brands', payload))
export const updateAdminBrand = ({ id, ...payload }) =>
  data(api.patch(`/admin/brands/${id}`, payload))
export const deleteAdminBrand = (id) => data(api.delete(`/admin/brands/${id}`))

export const createAdminBanner = (payload) => data(api.post('/admin/banners', payload))
export const updateAdminBanner = ({ id, ...payload }) =>
  data(api.patch(`/admin/banners/${id}`, payload))
export const deleteAdminBanner = (id) => data(api.delete(`/admin/banners/${id}`))
export const createAdminFaq = (payload) => data(api.post('/admin/faqs', payload))
export const updateAdminFaq = ({ id, ...payload }) =>
  data(api.patch(`/admin/faqs/${id}`, payload))
export const deleteAdminFaq = (id) => data(api.delete(`/admin/faqs/${id}`))
export const getAdminSettings = () => data(api.get('/admin/settings'))
export const updateAdminSettings = (payload) => data(api.patch('/admin/settings', payload))

export const updateAdminReviewStatus = ({ id, active }) =>
  data(api.patch(`/admin/reviews/${id}/status`, { active }))
export const deleteAdminReview = (id) => data(api.delete(`/admin/reviews/${id}`))
export const updateAdminQuestion = ({ id, ...payload }) =>
  data(api.patch(`/admin/questions/${id}`, payload))

export const createAdminOffer = (payload) => data(api.post('/admin/offers', payload))
export const updateAdminOffer = ({ id, ...payload }) =>
  data(api.patch(`/admin/offers/${id}`, payload))
export const deleteAdminOffer = (id) => data(api.delete(`/admin/offers/${id}`))
export const createAdminCoupon = (payload) => data(api.post('/admin/coupons', payload))
export const updateAdminCoupon = ({ id, ...payload }) =>
  data(api.patch(`/admin/coupons/${id}`, payload))
export const deleteAdminCoupon = (id) => data(api.delete(`/admin/coupons/${id}`))

export const getAdminSalesReport = (params = {}) =>
  data(api.get('/admin/reports/sales', { params }))
export const getAdminOrdersReport = (params = {}) =>
  data(api.get('/admin/reports/orders', { params }))
export const getAdminProductsReport = (params = {}) =>
  data(api.get('/admin/reports/products', { params }))
export const getAdminLowStock = (params = {}) =>
  data(api.get('/admin/products/low-stock', { params }))

export async function uploadProductImages({ productId, files, altText = '', sortOrder = 0, onUploadProgress }) {
  const selectedFiles = Array.from(files || [])
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
  const invalid = selectedFiles.find((file) => !allowedTypes.has(file.type) || file.size > 5 * 1024 * 1024)
  if (invalid) {
    throw new Error('Images must be JPG, PNG or WebP files up to 5 MB each.')
  }
  const formData = new FormData()
  selectedFiles.forEach((file) => formData.append('images', file))
  formData.append('altText', altText)
  formData.append('sortOrder', String(sortOrder))
  return data(api.post(`/admin/media/products/${productId}/images`, formData, {
    onUploadProgress,
    headers: { 'Content-Type': 'multipart/form-data' },
  }))
}

export async function uploadTaxonomyImage({ type, id, file, onUploadProgress }) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('The image must be JPG, PNG or WebP and no larger than 5 MB.')
  }
  const formData = new FormData()
  formData.append('image', file)
  return data(api.post(`/admin/media/${type}/${id}/image`, formData, {
    onUploadProgress,
    headers: { 'Content-Type': 'multipart/form-data' },
  }))
}
