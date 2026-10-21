import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { fetchCategories } from '../../lib/services/catalogService'

export function useCategories(options = {}) {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: fetchCategories,
    ...options,
  })
}
