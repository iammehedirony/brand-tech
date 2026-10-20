import { useCallback, useEffect, useMemo, useState } from 'react'
import { MOCK_DB } from '../data/mockData'
import { DbContext } from './dbContextObject'

export function DbProvider({ children }) {
  const [theme, setThemeState] = useState('dark')
  const db = MOCK_DB

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const setTheme = useCallback((nextTheme) => {
    setThemeState((currentTheme) => {
      const resolved =
        typeof nextTheme === 'function' ? nextTheme(currentTheme) : nextTheme
      return resolved === 'light' ? 'light' : 'dark'
    })
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((currentTheme) =>
      currentTheme === 'light' ? 'dark' : 'light',
    )
  }, [])

  const updateDb = useCallback(() => db, [db])
  const replaceDb = useCallback(() => db, [db])
  const resetDb = useCallback(() => db, [db])

  const value = useMemo(
    () => ({
      db,
      updateDb,
      replaceDb,
      resetDb,
      theme,
      setTheme,
      toggleTheme,
    }),
    [
      db,
      updateDb,
      replaceDb,
      resetDb,
      theme,
      setTheme,
      toggleTheme,
    ],
  )

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>
}

export default DbProvider
