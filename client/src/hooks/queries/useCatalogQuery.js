import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { fetchCatalogSnapshot } from '../../lib/services/catalogService'
import { useUIStore } from '../../store/useUIStore'

const emptyCatalog = {
  categories: [],
  products: [],
  brands: [],
  tags: [],
}

export function useCatalogQuery() {
  const catalogQuery = useQuery({
    queryKey: queryKeys.catalog.snapshot,
    queryFn: fetchCatalogSnapshot,
  })
  const theme = useUIStore((state) => state.theme)
  const setTheme = useUIStore((state) => state.setTheme)
  const toggleTheme = useUIStore((state) => state.toggleTheme)

  return {
    db: catalogQuery.data || emptyCatalog,
    theme,
    setTheme,
    toggleTheme,
    isLoading: catalogQuery.isLoading,
    error: catalogQuery.error,
  }
}

export default useCatalogQuery
