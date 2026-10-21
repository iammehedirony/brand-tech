import { api } from '../api'

export async function getProfile() {
  const response = await api.get('/users/me')
  return response.data.data.user
}

export async function updateProfile(payload) {
  const response = await api.patch('/users/me', payload)
  return response.data.data.user
}

export async function changePassword(payload) {
  const response = await api.patch('/auth/password', payload)
  return response.data.data
}

export async function listAddresses() {
  const response = await api.get('/users/me/addresses')
  return response.data.data.addresses
}

export async function createAddress(payload) {
  const response = await api.post('/users/me/addresses', payload)
  return response.data.data.address
}

export async function updateAddress({ id, ...payload }) {
  const response = await api.patch(`/users/me/addresses/${id}`, payload)
  return response.data.data.address
}

export async function deleteAddress(id) {
  const response = await api.delete(`/users/me/addresses/${id}`)
  return response.data.data
}
