import { create } from 'zustand'

export const useCartStore = create(() => ({
  storedCart: { version: 1, items: [] },
  storedWishlist: [],
  storedCompare: [],
}))
