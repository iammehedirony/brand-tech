import { useContext } from 'react'
import { CommerceContext } from '../context/commerceContextObject'

export function useCommerce() {
  const context = useContext(CommerceContext)

  if (!context) {
    throw new Error('useCommerce must be used inside a CommerceProvider.')
  }

  return context
}

export default useCommerce
