import { api } from '../api'

export async function fetchCategories() {
  const response = await api.get('/categories')
  return response.data.data.categories
}

export async function fetchCatalogSnapshot() {
  const [categoriesResponse, productsResponse, brandsResponse, tagsResponse] =
    await Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { page: 1, limit: 100 } }),
      api.get('/brands'),
      api.get('/tags'),
    ])

  return {
    categories: categoriesResponse.data.data.categories,
    products: productsResponse.data.data.products,
    brands: brandsResponse.data.data.brands,
    tags: tagsResponse.data.data.tags,
  }
}
