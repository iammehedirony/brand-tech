import { api } from '../api'

function arrayOrEmpty(value) {
  return Array.isArray(value) ? value : []
}

function normalizeSpecifications(value) {
  return arrayOrEmpty(value)
    .map((group) => ({
      group: String(group?.group || group?.title || '').trim(),
      items: arrayOrEmpty(group?.items)
        .map((item) => ({
          label: String(item?.label || item?.key || '').trim(),
          value: String(item?.value || '').trim(),
        }))
        .filter((item) => item.label && item.value),
    }))
    .filter((group) => group.group && group.items.length)
}

function normalizeDateTimeLocal(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function normalizeProduct(product) {
  if (!product) return null

  const categories = arrayOrEmpty(product.categories).map((category) => ({
    ...category,
    isPrimary: category?.isPrimary === true,
  }))
  const primaryCategory =
    categories.find((category) => category.isPrimary) || categories[0] || null
  if (primaryCategory) primaryCategory.isPrimary = true

  return {
    ...product,
    desc: product.desc ?? product.description ?? '',
    specifications: normalizeSpecifications(product.specifications),
    old: product.old ?? product.compareAtPrice ?? null,
    categories,
    primaryCategory,
    categoryIds: categories
      .map((category) => Number(category.id))
      .filter((id) => Number.isInteger(id) && id > 0),
    primaryCategoryId: primaryCategory?.id ?? '',
    brand: typeof product.brand === 'object' ? product.brand?.name || '' : product.brand || '',
    images: arrayOrEmpty(product.images).map((image) =>
      typeof image === 'string' ? image : image?.url,
    ).filter(Boolean),
    tag: product.tag ?? product.tags?.[0]?.name ?? '',
    flashSale: product.flashSale === true,
    flashSaleActive: product.flashSaleActive ?? product.flashSale === true,
    flashSaleEndsAt: normalizeDateTimeLocal(product.flashSaleEndsAt),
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
    facets: response.data.data?.facets || null,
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
  const brand = response.data.data.brand
  return {
    ...brand,
    logo: brand.logo || brand.imageUrl,
    products: normalizeProducts(brand?.products),
  }
}

export async function fetchCatalogSnapshot() {
  const [categoriesResponse, productsResponse, brandsResponse, tagsResponse, bannersResponse] =
    await Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { page: 1, limit: 100 } }),
      api.get('/brands'),
      api.get('/tags'),
      api.get('/banners'),
    ])

  return {
    categories: arrayOrEmpty(categoriesResponse.data.data?.categories),
    products: normalizeProducts(productsResponse.data.data?.products),
    brands: arrayOrEmpty(brandsResponse.data.data?.brands).map((brand) => ({
      ...brand,
      logo: brand.logo || brand.imageUrl,
    })),
    tags: arrayOrEmpty(tagsResponse.data.data?.tags),
    banners: arrayOrEmpty(bannersResponse.data.data?.banners).map((banner) => ({
      ...banner,
      image: banner.image || banner.imageUrl,
      link: banner.link || banner.linkUrl,
      order: banner.order ?? banner.sortOrder,
    })),
    settings: {},
  }
}
