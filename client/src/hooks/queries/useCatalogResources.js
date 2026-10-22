import { useQuery } from '@tanstack/react-query'
import {
  fetchBrand,
  fetchCategories,
  fetchCategory,
  fetchProduct,
  fetchProducts,
} from '../../lib/services/catalogService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useProductsQuery(filters = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: () => fetchProducts(filters),
    placeholderData: (previous) => previous,
    ...options,
  })
}

export function useProductQuery(idOrSlug) {
  return useQuery({
    queryKey: queryKeys.products.detail(idOrSlug),
    queryFn: () => fetchProduct(idOrSlug),
    enabled: Boolean(idOrSlug),
  })
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: fetchCategories,
  })
}

export function useCategoryQuery(slug) {
  return useQuery({
    queryKey: queryKeys.categories.detail(slug),
    queryFn: () => fetchCategory(slug),
    enabled: Boolean(slug),
  })
}

export function useBrandQuery(slug) {
  return useQuery({
    queryKey: queryKeys.brands.detail(slug),
    queryFn: () => fetchBrand(slug),
    enabled: Boolean(slug),
  })
}


