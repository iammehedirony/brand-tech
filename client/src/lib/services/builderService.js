import { api } from '../api'
import { normalizeProduct } from './catalogService'

const PART_LABELS = {
  CPU: 'CPU',
  COOLER: 'CPU Cooler',
  MOTHERBOARD: 'Motherboard',
  MEMORY: 'RAM',
  STORAGE: 'Storage',
  GPU: 'Graphics Card',
  PSU: 'Power Supply',
  CASE: 'Casing',
  MONITOR: 'Monitor',
  PERIPHERAL: 'Accessories',
  OTHER: 'Accessories',
}

function normalizeBuilderProduct(product) {
  const normalized = normalizeProduct(product)
  return normalized
    ? { ...normalized, part: PART_LABELS[product.part] || product.part }
    : null
}

export async function fetchBuilderParts(partType) {
  const response = await api.get(
    partType ? `/builder/parts/${encodeURIComponent(partType)}` : '/builder/parts',
  )
  return (response.data.data?.parts || []).map(normalizeBuilderProduct).filter(Boolean)
}

export async function validateBuilder({ selections, quantities }) {
  const response = await api.post('/builder/validate', { selections, quantities })
  return response.data.data
}

export async function estimateBuilder({ selections, quantities }) {
  const response = await api.post('/builder/estimate', { selections, quantities })
  return response.data.data
}

export async function listSavedBuilds() {
  const response = await api.get('/users/me/builds')
  return response.data.data.builds || []
}

export async function createSavedBuild(payload) {
  const response = await api.post('/users/me/builds', payload)
  return response.data.data
}

export async function updateSavedBuild({ id, ...payload }) {
  const response = await api.patch(`/users/me/builds/${id}`, payload)
  return response.data.data
}

export async function deleteSavedBuild(id) {
  const response = await api.delete(`/users/me/builds/${id}`)
  return response.data.data
}
