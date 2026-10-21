import { create } from 'zustand'

const storageKey = 'brandtech.guestCommerce'

function readGuestState() {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) || '{}')
    return {
      storedCart: value.storedCart || { version: 1, items: [] },
      storedWishlist: Array.isArray(value.storedWishlist) ? value.storedWishlist : [],
    }
  } catch {
    return {
      storedCart: { version: 1, items: [] },
      storedWishlist: [],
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
        }),
      )
      return state
    }),
}))

