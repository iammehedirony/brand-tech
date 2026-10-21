export function normalizeCart(value) {
  const source = Array.isArray(value) ? value : value?.items
  const quantities = new Map()

  if (Array.isArray(source)) {
    source.forEach((entry) => {
      const id = Number(
        typeof entry === 'object' ? entry.id ?? entry.productId : entry,
      )
      const quantity = Math.max(
        1,
        Math.floor(
          Number(typeof entry === 'object' ? entry.quantity : 1) || 1,
        ),
      )

      if (!Number.isInteger(id) || id <= 0) return
      quantities.set(id, (quantities.get(id) || 0) + quantity)
    })
  }

  return {
    version: 1,
    items: [...quantities.entries()].map(([id, quantity]) => ({
      id,
      quantity,
    })),
  }
}

export function normalizeIds(value) {
  if (!Array.isArray(value)) return []

  return [...new Set(value.map(Number).filter((id) => Number.isInteger(id) && id > 0))]
}


export async function hashPassword(password) {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error('Secure password hashing is not available in this browser.')
  }

  const bytes = new TextEncoder().encode(`brandtech-demo:${password}`)
  const digest = await subtle.digest('SHA-256', bytes)

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}


export function statusTone(status) {
  if (status === 'Delivered') return 'is-success'
  if (status === 'Cancelled') return 'is-danger'
  if (status === 'Pending') return 'is-warning'
  return 'is-info'
}

