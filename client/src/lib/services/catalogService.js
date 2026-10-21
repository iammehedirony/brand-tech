import { api } from '../api'

function arrayOrEmpty(value) {
  return Array.isArray(value) ? value : []
}

export function normalizeProduct(product) {
  if (!product) return null

  return {
    ...product,
    desc: product.desc ?? product.description ?? '',
    old: product.old ?? product.compareAtPrice ?? null,
    specs: product.specs ?? product.specifications ?? {},
    cat: product.cat ?? product.category?.name ?? '',
    brand: typeof product.brand === 'object' ? product.brand?.name || '' : product.brand || '',
    images: arrayOrEmpty(product.images).map((image) =>
      typeof image === 'string' ? image : image?.url,
    ).filter(Boolean),
    tag: product.tag ?? product.tags?.[0]?.name ?? '',
  }
}

function normalizeProducts(value) {
  return arrayOrEmpty(value).map(normalizeProduct).filter(Boolean)
}

export async function fetchCategories() {
  const response = await api.get('/categories')
  return arrayOrEmpty(response.data.data?.categories)
}

export async function fetchProducts(params = {}) {
  const response = await api.get('/products', { params })
  return {
    products: normalizeProducts(response.data.data?.products),
    meta: response.data.meta || {},
  }
}

export async function fetchProduct(idOrSlug) {
  const value = String(idOrSlug)
  const response = await (value.match(/^\d+$/)
    ? api.get(`/products/${value}`)
    : api.get(`/products/slug/${value}`))
  return normalizeProduct(response.data.data?.product)
}

export async function fetchCategory(slug) {
  const response = await api.get(`/categories/${slug}`)
  return {
    ...response.data.data.category,
    products: normalizeProducts(response.data.data.category?.products),
  }
}

export async function fetchBrand(slug) {
  const response = await api.get(`/brands/${slug}`)
  return {
    ...response.data.data.brand,
    products: normalizeProducts(response.data.data.brand?.products),
  }
}

export async function fetchCatalogSnapshot() {
  const [categoriesResponse, productsResponse, brandsResponse, tagsResponse, homeResponse] =
    await Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { page: 1, limit: 100 } }),
      api.get('/brands'),
      api.get('/tags'),
      api.get('/home'),
    ])
  const home = homeResponse.data.data || {}

  return {
    categories: arrayOrEmpty(categoriesResponse.data.data?.categories),
    products: normalizeProducts(productsResponse.data.data?.products),
    brands: arrayOrEmpty(brandsResponse.data.data?.brands),
    tags: arrayOrEmpty(tagsResponse.data.data?.tags),
    banners: arrayOrEmpty(home.banners).map((banner) => ({
      ...banner,
      image: banner.image || banner.imageUrl,
      link: banner.link || banner.linkUrl,
      order: banner.order ?? banner.sortOrder,
    })),
    sections: arrayOrEmpty(home.sections).map((section) => ({
      ...section,
      order: section.order ?? section.sortOrder,
    })),
    reviews: [],
    testimonials: [],
    faqs: [],
    settings: {},
  }
}
