import { create } from 'zustand'

export const useUIStore = create((set) => ({
  theme: 'dark',
  setTheme: (nextTheme) =>
    set((state) => {
      const resolved =
        typeof nextTheme === 'function' ? nextTheme(state.theme) : nextTheme
      const theme = resolved === 'light' ? 'light' : 'dark'
      document.documentElement.dataset.theme = theme
      return { theme }
    }),
  toggleTheme: () =>
    set((state) => {
      const theme = state.theme === 'light' ? 'dark' : 'light'
      document.documentElement.dataset.theme = theme
      return { theme }
    }),
}))
