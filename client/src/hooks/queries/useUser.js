import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { getProfile, listAddresses } from '../../lib/services/userService'

export function useUser() {
  const profileQuery = useQuery({
    queryKey: queryKeys.user.profile,
    queryFn: getProfile,
  })
  const addressesQuery = useQuery({
    queryKey: queryKeys.user.addresses,
    queryFn: listAddresses,
  })

  return {
    profile: profileQuery.data || null,
    addresses: addressesQuery.data || [],
    isLoading: profileQuery.isLoading || addressesQuery.isLoading,
    error: profileQuery.error || addressesQuery.error,
  }
}

export default useUser
