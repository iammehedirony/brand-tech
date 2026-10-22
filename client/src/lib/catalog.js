import { slugify } from '../data/navigation'

export function productPath(product) {
  const id = typeof product === 'object' ? product?.id : product
  const name = typeof product === 'object' ? product?.name : ''
  return `/p/${id}${name ? `-${slugify(name)}` : ''}`
}

export function getStoreProducts(db, { includeInactive = false } = {}) {
  const products = Array.isArray(db?.products) ? db.products : []
  return includeInactive
    ? products
    : products.filter((product) => product?.active !== false)
}

export function productCategoryNames(product) {
  const names = Array.isArray(product?.categories)
    ? product.categories.map((category) => category?.name).filter(Boolean)
    : []
  return [...new Set(names)]
}

export function getSellingPrice(product) {
  return Number(product?.price) || 0
}

export function getComparingPrice(product) {
  return Number(product?.old) || 0
}

export function getDiscountPercent(product) {
  const price = getSellingPrice(product)
  const compareAt = getComparingPrice(product)
  return compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0
}

export function getStockState(product, lowStock = 5) {
  const stock = Number(product?.stock) || 0
  if (stock <= 0) return { label: 'Out of stock', tone: 'out' }
  if (stock < Number(lowStock)) {
    return { label: `Only ${stock} left`, tone: 'low' }
  }
  return { label: 'In stock', tone: 'in' }
}

function levenshtein(first, second) {
  const row = Array.from({ length: second.length + 1 }, (_, index) => index)

  for (let i = 1; i <= first.length; i += 1) {
    let previous = row[0]
    row[0] = i

    for (let j = 1; j <= second.length; j += 1) {
      const stored = row[j]
      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (first[i - 1] === second[j - 1] ? 0 : 1),
      )
      previous = stored
    }
  }

  return row[second.length]
}

export function matchesProductQuery(product, query) {
  if (!product) return false
  const normalizedQuery = String(query || '').trim().toLowerCase()
  if (!normalizedQuery) return true

  const haystack =
    `${product.name} ${product.brand} ${productCategoryNames(product).join(' ')} ${
      product.code || ''
    } ${product.tag || ''}`.toLowerCase()
  const words = haystack.split(/[^a-z0-9]+/).filter(Boolean)

  return normalizedQuery
    .split(/\s+/)
    .filter(Boolean)
    .every(
      (term) =>
        haystack.includes(term) ||
        (term.length > 3 &&
          words.some(
            (word) =>
              levenshtein(term, word) <= (term.length > 6 ? 2 : 1),
          )),
    )
}

export function filterProducts(
  products,
  {
    category = 'All',
    brand = '',
    part = '',
    stockOnly = false,
    min = '',
    max = '',
    query = '',
    categoryAliases = null,
  } = {},
) {
  return products.filter((product) => {
    if (product.active === false) return false
    const productCategories = productCategoryNames(product)
    const categoryNames = categoryAliases?.[category]
    if (
      category !== 'All' &&
      (categoryNames
        ? !categoryNames.some((name) => productCategories.includes(name))
        : !productCategories.includes(category))
    ) {
      return false
    }
    if (brand && product.brand !== brand) return false
    if (part && product.part !== part) return false
    if (stockOnly && Number(product.stock) <= 0) return false
    if (!matchesProductQuery(product, query)) return false

    const price = getSellingPrice(product)
    if (min !== '' && price < Number(min)) return false
    if (max !== '' && price > Number(max)) return false

    return true
  })
}

export function sortProducts(products, sort) {
  const sorted = products.slice()
  const priceOf = (product) => getSellingPrice(product)
  const discountOf = (product) => getDiscountPercent(product)

  if (sort === 'pl') sorted.sort((first, second) => priceOf(first) - priceOf(second))
  else if (sort === 'ph') sorted.sort((first, second) => priceOf(second) - priceOf(first))
  else if (sort === 'nw') sorted.sort((first, second) => Number(second.id) - Number(first.id))
  else if (sort === 'dc') sorted.sort((first, second) => discountOf(second) - discountOf(first))
  else if (sort === 'az') sorted.sort((first, second) => first.name.localeCompare(second.name))

  return sorted
}

export function getSimilarProducts(products, product, limit = 4) {
  if (!product) return []

  const productCategories = new Set(productCategoryNames(product))

  return products
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        candidate.active !== false &&
        productCategoryNames(candidate).some((name) =>
          productCategories.has(name),
        ),
    )
    .sort(
      (first, second) =>
        Number(second.brand === product.brand) -
        Number(first.brand === product.brand),
    )
    .slice(0, limit)
}

