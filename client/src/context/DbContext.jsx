import { useCallback, useEffect, useMemo } from 'react'
import { createEmptyDb, normalizeDb } from '../data/seed'
import { useLocalStorageDb } from '../hooks/useLocalStorageDb'
import { STORAGE_KEYS } from '../lib/storage'
import { DbContext } from './dbContextObject'

export function DbProvider({ children }) {
  const [storedDb, setStoredDb, dbStorage] = useLocalStorageDb(
    STORAGE_KEYS.db,
    null,
  )
  const [storedTheme, setStoredTheme, themeStorage] = useLocalStorageDb(
    STORAGE_KEYS.theme,
    'dark',
    { raw: true },
  )

  const db = useMemo(() => normalizeDb(storedDb), [storedDb])
  const theme = storedTheme === 'light' ? 'light' : 'dark'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!storedDb || storedDb.schemaVersion !== db.schemaVersion) {
      setStoredDb(db)
    }
  }, [db, setStoredDb, storedDb])

  const setTheme = useCallback(
    (nextTheme) => {
      setStoredTheme((currentTheme) => {
        const resolved =
          typeof nextTheme === 'function' ? nextTheme(currentTheme) : nextTheme
        return resolved === 'light' ? 'light' : 'dark'
      })
    },
    [setStoredTheme],
  )

  const toggleTheme = useCallback(() => {
    setStoredTheme((currentTheme) =>
      currentTheme === 'light' ? 'dark' : 'light',
    )
  }, [setStoredTheme])

  const updateDb = useCallback(
    (updater) => {
      setStoredDb((currentDb) => {
        const normalized = normalizeDb(currentDb)
        const nextDb =
          typeof updater === 'function' ? updater(normalized) : updater
        return normalizeDb(nextDb)
      })
    },
    [setStoredDb],
  )

  const replaceDb = useCallback(
    (nextDb) => {
      setStoredDb(normalizeDb(nextDb))
    },
    [setStoredDb],
  )

  const resetDb = useCallback(() => {
    const nextDb = createEmptyDb()
    setStoredDb(nextDb)
    return nextDb
  }, [setStoredDb])

  const storageError = dbStorage.error || themeStorage.error

  const value = useMemo(
    () => ({
      db,
      updateDb,
      replaceDb,
      resetDb,
      theme,
      setTheme,
      toggleTheme,
      storageError,
      storageKeys: STORAGE_KEYS,
    }),
    [
      db,
      updateDb,
      replaceDb,
      resetDb,
      theme,
      setTheme,
      toggleTheme,
      storageError,
    ],
  )

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>
}

export default DbProvider
