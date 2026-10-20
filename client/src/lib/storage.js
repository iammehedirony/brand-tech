export const STORAGE_KEYS = Object.freeze({
  db: 'bt_cms_demo_v2',
  theme: 'bt_theme_brandtech_v2',
  cart: 'bt_cart_v1',
  wishlist: 'bt_wishlist_v1',
  compare: 'bt_compare_v1',
  session: 'bt_session_v1',
})

export const STORAGE_CHANGE_EVENT = 'brandtech:storage-change'

function getStorage() {
  if (typeof window === 'undefined') return null

  try {
    return window.localStorage
  } catch {
    return null
  }
}

function emitChange(key) {
  if (typeof window === 'undefined') return

  window.dispatchEvent(
    new CustomEvent(STORAGE_CHANGE_EVENT, {
      detail: { key },
    }),
  )
}

export function readStorageValue(key, fallback, { raw = false } = {}) {
  const storage = getStorage()
  if (!storage) return fallback

  try {
    const stored = storage.getItem(key)
    if (stored === null) return fallback
    return raw ? stored : JSON.parse(stored)
  } catch (error) {
    console.warn(`Could not read localStorage key "${key}".`, error)
    return fallback
  }
}

export function writeStorageValue(key, value, { raw = false } = {}) {
  const storage = getStorage()
  if (!storage) throw new Error('localStorage is not available.')

  const serialized = raw ? String(value) : JSON.stringify(value)
  if (serialized === undefined) throw new Error('Value cannot be serialized.')

  storage.setItem(key, serialized)
  emitChange(key)
}

export function removeStorageValue(key) {
  const storage = getStorage()
  if (!storage) throw new Error('localStorage is not available.')

  storage.removeItem(key)
  emitChange(key)
}

export function subscribeToStorage(key, listener) {
  if (typeof window === 'undefined') return () => {}

  const handleStorage = (event) => {
    if (event.key === null || event.key === key) listener()
  }

  const handleLocalChange = (event) => {
    if (event.detail?.key === key) listener()
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener(STORAGE_CHANGE_EVENT, handleLocalChange)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(STORAGE_CHANGE_EVENT, handleLocalChange)
  }
}
