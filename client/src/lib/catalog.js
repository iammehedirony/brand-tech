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

export function getFlashEndMs(settings) {
  const time = Date.parse(String(settings?.flashEnd || '').replace(' ', 'T'))
  return Number.isFinite(time) ? time : 0
}

export function isFlashActive(product, settings, now = Date.now()) {
  return Boolean(
    product?.flash &&
      Number(product.flashPrice) > 0 &&
      Number(product.flashPrice) < Number(product.price) &&
      now < getFlashEndMs(settings),
  )
}

export function getSellingPrice(product, settings, now = Date.now()) {
  return isFlashActive(product, settings, now)
    ? Number(product.flashPrice)
    : Number(product.price) || 0
}

export function getComparingPrice(product, settings, now = Date.now()) {
  return isFlashActive(product, settings, now)
    ? Number(product.price) || 0
    : Number(product.old) || 0
}

export function getDiscountPercent(product, settings, now = Date.now()) {
  const price = getSellingPrice(product, settings, now)
  const compareAt = getComparingPrice(product, settings, now)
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

export function getProductReviews(db, productId) {
  return (db?.reviews || [])
    .filter(
      (review) =>
        Number(review.pid) === Number(productId) &&
        review.status !== 'Hidden',
    )
    .slice()
    .reverse()
}

export function getProductQuestions(db, productId) {
  return (db?.questions || [])
    .filter((question) => Number(question.pid) === Number(productId))
    .slice()
    .reverse()
}

export function getProductRating(db, productId) {
  const reviews = getProductReviews(db, productId)
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) /
      reviews.length
    : 0

  return { average, count: reviews.length, reviews }
}

export function parseSpecs(value) {
  const groups = []
  let current = null

  String(value || '')
    .split('\n')
    .forEach((rawLine) => {
      const line = rawLine.trim()
      if (!line) return

      if (line.startsWith('##')) {
        current = { name: line.slice(2).trim(), rows: [] }
        groups.push(current)
        return
      }

      if (!current) {
        current = { name: 'Details', rows: [] }
        groups.push(current)
      }

      const separator = line.indexOf(':')
      current.rows.push(
        separator < 0
          ? ['', line]
          : [line.slice(0, separator).trim(), line.slice(separator + 1).trim()],
      )
    })

  return groups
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
      product.part || ''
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
    spec = '',
    query = '',
    settings,
    now = Date.now(),
  } = {},
) {
  return products.filter((product) => {
    if (product.active === false) return false
    if (category !== 'All' && product.cat !== category) return false
    if (brand && product.brand !== brand) return false
    if (part && product.part !== part) return false
    if (stockOnly && Number(product.stock) <= 0) return false
    if (!matchesProductQuery(product, query)) return false

    const price = getSellingPrice(product, settings, now)
    if (min !== '' && price < Number(min)) return false
    if (max !== '' && price > Number(max)) return false

    if (spec) {
      const specText = [
        product.specs,
        product.features,
        product.desc,
        product.socket,
        product.ddr,
        product.form,
      ]
        .join(' ')
        .toLowerCase()

      if (!specText.includes(String(spec).toLowerCase())) return false
    }

    return true
  })
}

export function sortProducts(products, sort, settings, now = Date.now()) {
  const sorted = products.slice()
  const priceOf = (product) => getSellingPrice(product, settings, now)
  const discountOf = (product) => getDiscountPercent(product, settings, now)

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
          Number(first.brand === product.brand) ||
        Number(second.part === product.part) -
          Number(first.part === product.part),
    )
    .slice(0, limit)
}

export function getSectionProducts(db, section, settings, limit = 4) {
  const products = getStoreProducts(db)
  const filtered = products.filter((product) => {
    if (section.type === 'Category') return product.cat === section.value
    if (section.type === 'Brand') return product.brand === section.value
    if (section.type === 'Tag') return product.tag === section.value
    return isFlashActive(product, settings)
  })

  return filtered.slice(0, limit)
}

export function getFlashProducts(db, settings, now = Date.now()) {
  return getStoreProducts(db).filter((product) =>
    isFlashActive(product, settings, now),
  )
}

export function getOfferProducts(db) {
  return getStoreProducts(db).filter((product) => Number(product.old) > 0)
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

export function formatCountdown(target, now = Date.now()) {
  const remaining = Math.max(0, Number(target) - now)
  if (remaining <= 0) return ''

  const totalSeconds = Math.floor(remaining / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, '0')
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')

  return `${days}d ${hours}:${minutes}:${seconds}`
}
