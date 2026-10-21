import { create } from 'zustand'

const storageKey = 'brandtech.guestCommerce'

function readGuestState() {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) || '{}')
    return {
      storedCart: value.storedCart || { version: 1, items: [] },
      storedWishlist: Array.isArray(value.storedWishlist) ? value.storedWishlist : [],
      storedCompare: Array.isArray(value.storedCompare) ? value.storedCompare : [],
    }
  } catch {
    return {
      storedCart: { version: 1, items: [] },
      storedWishlist: [],
      storedCompare: [],
    }
  }
}

export const useCartStore = create((set) => ({
  ...readGuestState(),
  persist: () =>
    set((state) => {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          storedCart: state.storedCart,
          storedWishlist: state.storedWishlist,
          storedCompare: state.storedCompare,
        }),
      )
      return state
    }),
}))
