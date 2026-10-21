import { create } from 'zustand'

const THEME_KEY = 'bt_theme_brandtech_v2'
const DEFAULT_THEME = 'light'

function readStoredTheme() {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

function storeTheme(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme)
  } catch {
    /* ignore unavailable storage */
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  storeTheme(theme)
}

export const useUIStore = create((set) => ({
  theme: readStoredTheme(),
  setTheme: (nextTheme) =>
    set((state) => {
      const resolved =
        typeof nextTheme === 'function' ? nextTheme(state.theme) : nextTheme
      const theme = resolved === 'dark' ? 'dark' : DEFAULT_THEME
      applyTheme(theme)
      return { theme }
    }),
  toggleTheme: () =>
    set((state) => {
      const theme = state.theme === 'light' ? 'dark' : 'light'
      applyTheme(theme)
      return { theme }
    }),
}))
