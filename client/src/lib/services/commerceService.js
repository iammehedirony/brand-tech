import { api } from '../api'
import { normalizeProduct } from './catalogService'

function normalizeCartResponse(data) {
  const cart = data?.cart || {}
  const items = (cart.items || []).map((item) => ({
    id: Number(item.productId ?? item.product?.id),
    product: normalizeProduct(item.product),
    quantity: Number(item.quantity) || 0,
    requestedQuantity: Number(item.requestedQuantity ?? item.quantity) || 0,
    stock: Number(item.stock) || 0,
    price: Number(item.price) || 0,
    lineTotal: Number(item.lineTotal) || 0,
    isAvailable: item.isAvailable !== false,
  }))
  return {
    ...cart,
    items,
    itemCount: Number(cart.itemCount) || 0,
    subtotal: Number(cart.subtotal) || 0,
    hasUnavailableItems: Boolean(cart.hasUnavailableItems),
  }
}

export async function fetchCart() {
  const response = await api.get('/cart')
  return normalizeCartResponse(response.data.data)
}

export async function addCartItem({ productId, quantity }) {
  const response = await api.post('/cart/items', { productId, quantity })
  return normalizeCartResponse(response.data.data)
}

export async function updateCartItem({ productId, quantity }) {
  const response = await api.patch(`/cart/items/${productId}`, { quantity })
  return normalizeCartResponse(response.data.data)
}

export async function removeCartItem(productId) {
  const response = await api.delete(`/cart/items/${productId}`)
  return normalizeCartResponse(response.data.data)
}

export async function clearCart() {
  const response = await api.delete('/cart')
  return normalizeCartResponse(response.data.data)
}

export async function mergeGuestCart(items) {
  const response = await api.post('/cart/merge', { items })
  return normalizeCartResponse(response.data.data)
}

export async function fetchWishlist() {
  const response = await api.get('/wishlist')
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}

export async function addWishlist(productId) {
  const response = await api.post(`/wishlist/${productId}`)
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}

export async function removeWishlist(productId) {
  const response = await api.delete(`/wishlist/${productId}`)
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}

export async function fetchCompare() {
  const response = await api.get('/compare')
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}

export async function addCompare(productId) {
  const response = await api.post(`/compare/${productId}`)
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}

export async function removeCompare(productId) {
  const response = await api.delete(`/compare/${productId}`)
  return (response.data.data.products || []).map(normalizeProduct).filter(Boolean)
}
