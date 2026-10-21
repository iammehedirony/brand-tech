import { useQuery } from '@tanstack/react-query'
import {
  fetchBrand,
  fetchCategories,
  fetchCategory,
  fetchProduct,
  fetchProducts,
} from '../../lib/services/catalogService'
import {
  fetchCmsPage,
  fetchFaqs,
  fetchHomeContent,
} from '../../lib/services/cmsService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useProductsQuery(filters = {}) {
  return useQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: () => fetchProducts(filters),
    placeholderData: (previous) => previous,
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

export function useHomeContentQuery() {
  return useQuery({
    queryKey: queryKeys.cms.home,
    queryFn: fetchHomeContent,
  })
}

export function useFaqsQuery() {
  return useQuery({
    queryKey: queryKeys.cms.faqs,
    queryFn: fetchFaqs,
  })
}

export function useCmsPageQuery(slug) {
  return useQuery({
    queryKey: queryKeys.cms.page(slug),
    queryFn: () => fetchCmsPage(slug),
    enabled: Boolean(slug),
  })
}
