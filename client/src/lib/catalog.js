import { slugify } from '../data/navigation'

export function parseProductId(value) {
  const match = String(value || '').match(/^(\d+)/)
  return match ? Number(match[1]) : null
}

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

export function getStoreProduct(db, value) {
  const id =
    typeof value === 'number'
      ? value
      : Number.isFinite(Number(value))
        ? Number(value)
        : parseProductId(value)

  return getStoreProducts(db).find((product) => Number(product.id) === id) || null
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
    `${product.name} ${product.brand} ${product.cat} ${product.code || ''} ${
      product.tag || ''
    }`.toLowerCase()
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
  } = {},
) {
  return products.filter((product) => {
    if (product.active === false) return false
    if (category !== 'All' && product.cat !== category) return false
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

export function searchProducts(products, query) {
  return products.filter((product) => matchesProductQuery(product, query))
}

export function getSimilarProducts(products, product, limit = 4) {
  if (!product) return []

  return products
    .filter(
      (candidate) =>
        candidate.id !== product.id &&
        candidate.active !== false &&
        candidate.cat === product.cat,
    )
    .sort(
      (first, second) =>
        Number(second.brand === product.brand) -
        Number(first.brand === product.brand),
    )
    .slice(0, limit)
}

export function getProductCounts(db) {
  const products = getStoreProducts(db)
  return products.reduce(
    (counts, product) => {
      counts[product.cat] = (counts[product.cat] || 0) + 1
      counts.All += 1
      return counts
    },
    { All: 0 },
  )
}

