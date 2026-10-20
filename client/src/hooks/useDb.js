import { useContext } from 'react'
import { DbContext } from '../context/dbContextObject'

export function useDb() {
  const context = useContext(DbContext)

  if (!context) {
    throw new Error('useDb must be used inside a DbProvider.')
  }

  return context
}

export default useDb
