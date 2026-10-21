import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../lib/query/queryKeys'
import { fetchCatalogSnapshot } from '../../lib/services/catalogService'
import { useUIStore } from '../../store/useUIStore'

const emptyCatalog = {
  categories: [],
  products: [],
  brands: [],
  tags: [],
  banners: [],
  sections: [],
  reviews: [],
  testimonials: [],
  faqs: [],
  settings: {},
}

function normalizeCatalog(value) {
  const source = value || {}
  return {
    ...emptyCatalog,
    ...source,
    categories: Array.isArray(source.categories) ? source.categories : [],
    products: Array.isArray(source.products) ? source.products : [],
    brands: Array.isArray(source.brands) ? source.brands : [],
    tags: Array.isArray(source.tags) ? source.tags : [],
    banners: Array.isArray(source.banners) ? source.banners : [],
    sections: Array.isArray(source.sections) ? source.sections : [],
    reviews: Array.isArray(source.reviews) ? source.reviews : [],
    questions: Array.isArray(source.questions) ? source.questions : [],
    testimonials: Array.isArray(source.testimonials) ? source.testimonials : [],
    faqs: Array.isArray(source.faqs) ? source.faqs : [],
    settings: source.settings && typeof source.settings === 'object'
      ? source.settings
      : {},
  }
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
    db: normalizeCatalog(catalogQuery.data),
    theme,
    setTheme,
    toggleTheme,
    isLoading: catalogQuery.isLoading,
    error: catalogQuery.error,
  }
}

export default useCatalogQuery
