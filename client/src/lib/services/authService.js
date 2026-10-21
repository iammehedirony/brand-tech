import { api } from '../api'

export async function login(credentials) {
  const response = await api.post('/auth/login', credentials)
  return response.data.data
}

export async function register(credentials) {
  const response = await api.post('/auth/register', credentials)
  return response.data.data
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me')
  return response.data.data.user
}

export async function logout() {
  await api.post('/auth/logout')
}
