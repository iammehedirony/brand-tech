import { useCallback, useEffect, useRef, useState } from 'react'
import {
  readStorageValue,
  removeStorageValue,
  subscribeToStorage,
  writeStorageValue,
} from '../lib/storage'

export function useLocalStorageDb(key, initialValue, options = {}) {
  const raw = options.raw === true
  const [fallback] = useState(initialValue)
  const [value, setValueState] = useState(() =>
    readStorageValue(key, fallback, { raw }),
  )
  const valueRef = useRef(value)
  const [error, setError] = useState(null)

  const read = useCallback(
    () => readStorageValue(key, fallback, { raw }),
    [fallback, key, raw],
  )

  useEffect(() => {
    valueRef.current = value
  }, [value])

  useEffect(
    () =>
      subscribeToStorage(key, () => {
        const next = read()
        valueRef.current = next
        setValueState(next)
      }),
    [key, read],
  )

  const setValue = useCallback(
    (nextValue) => {
      const previous = valueRef.current
      const resolved =
        typeof nextValue === 'function' ? nextValue(previous) : nextValue

      valueRef.current = resolved
      setValueState(resolved)

      try {
        writeStorageValue(key, resolved, { raw })
        setError(null)
      } catch (storageError) {
        console.warn(`Could not write localStorage key "${key}".`, storageError)
        setError(storageError)
      }

      return resolved
    },
    [key, raw],
  )

  const reset = useCallback(() => {
    try {
      removeStorageValue(key)
      setError(null)
    } catch (storageError) {
      console.warn(`Could not remove localStorage key "${key}".`, storageError)
      setError(storageError)
    }

    valueRef.current = fallback
    setValueState(fallback)
    return fallback
  }, [fallback, key])

  return [value, setValue, { error, reset }]
}

export default useLocalStorageDb
