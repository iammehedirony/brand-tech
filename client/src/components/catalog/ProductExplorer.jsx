import { useMemo, useRef, useState } from 'react'
import Icon from '../ui/Icon'
import ProductCard from './ProductCard'
import {
  filterProducts,
  productCategoryNames,
  sortProducts,
} from '../../lib/catalog'
import { getStoreCategories, isRootCategory } from '../../data/navigation'

const SORT_OPTIONS = [
  ['', 'Sort: default'],
  ['pl', 'Price: low to high'],
  ['ph', 'Price: high to low'],
  ['nw', 'Newest'],
  ['dc', 'Biggest discount'],
  ['az', 'Name A to Z'],
]

const PAGE_SIZE = 12

export default function ProductExplorer({
  products,
  db,
  settings,
  title = 'Featured products',
  eyebrow = '',
  initialCategory = 'All',
  initialBrand = '',
  initialPart = '',
  initialStockOnly = false,
  initialMin = '',
  initialMax = '',
  initialSort = '',
  partOptions = [],
  categoryCounts: providedCategoryCounts = null,
  syncKey = '',
  onFiltersChange,
  showCategoryChips = true,
  showFilters = true,
  rootCategoriesOnly = false,
  emptyMessage = 'Try a different category or clear the filters.',
  serverMode = false,
  pagination = null,
  onPageChange,
}) {
  const categories = useMemo(() => getStoreCategories(db), [db])
  const [category, setCategory] = useState(initialCategory)
  const [brand, setBrand] = useState(initialBrand)
  const [part, setPart] = useState(initialPart)
  const [stockOnly, setStockOnly] = useState(Boolean(initialStockOnly))
  const [min, setMin] = useState(initialMin)
  const [max, setMax] = useState(initialMax)
  const [sort, setSort] = useState(initialSort)
  const [page, setPage] = useState(1)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [syncedUrlKey, setSyncedUrlKey] = useState(syncKey)
  const resultsRef = useRef(null)

  if (syncKey !== syncedUrlKey) {
    setSyncedUrlKey(syncKey)
    setBrand(initialBrand)
    setPart(initialPart)
    setPage(1)
  }

  const rootCategories = useMemo(() => {
    const roots = categories.filter(isRootCategory)
    return rootCategoriesOnly ? roots.slice(0, 8) : roots
  }, [categories, rootCategoriesOnly])
  const chipCategories =
    rootCategoriesOnly && rootCategories.length ? rootCategories : categories

  const { categoryAliases, rootNameByCategoryName } = useMemo(() => {
    if (!rootCategoriesOnly) {
      return { categoryAliases: null, rootNameByCategoryName: null }
    }

    const categoryById = new Map(
      categories.map((item) => [Number(item.id), item]),
    )

    function rootFor(item) {
      let current = item
      const seen = new Set()
      while (
        current?.parentId !== null &&
        current?.parentId !== undefined &&
        !seen.has(current.id)
      ) {
        seen.add(current.id)
        const parent = categoryById.get(Number(current.parentId))
        if (!parent) break
        current = parent
      }
      return current
    }

    const aliases = {}
    const rootNames = new Map()
    for (const item of categories) {
      const root = rootFor(item)
      if (!root) continue
      rootNames.set(item.name, root.name)
      if (!aliases[root.name]) aliases[root.name] = []
      aliases[root.name].push(item.name)
    }

    return { categoryAliases: aliases, rootNameByCategoryName: rootNames }
  }, [categories, rootCategoriesOnly])

  const countSource = useMemo(
    () =>
      serverMode
        ? products
        : filterProducts(products, {
            brand,
            part,
            stockOnly,
            min,
            max,
            categoryAliases,
          }),
    [products, serverMode, brand, part, stockOnly, min, max, categoryAliases],
  )

  const categoryCounts = useMemo(() => {
    if (serverMode && providedCategoryCounts) {
      const counts = {
        All:
          Number(providedCategoryCounts.All ?? pagination?.total) || 0,
      }
      for (const item of chipCategories) {
        counts[item.name] = Number(providedCategoryCounts[item.name]) || 0
      }
      return counts
    }

    const counts = { All: countSource.length }
    for (const item of chipCategories) counts[item.name] = 0

    for (const product of countSource) {
      const names = productCategoryNames(product)
      if (rootNameByCategoryName) {
        const matchedRoots = new Set()
        for (const name of names) {
          const rootName = rootNameByCategoryName.get(name)
          if (rootName) matchedRoots.add(rootName)
        }
        for (const name of matchedRoots) counts[name] = (counts[name] || 0) + 1
      } else {
        for (const name of names) counts[name] = (counts[name] || 0) + 1
      }
    }

    return counts
  }, [
    serverMode,
    providedCategoryCounts,
    pagination,
    countSource,
    chipCategories,
    rootNameByCategoryName,
  ])

  const brandOptions = useMemo(() => {
    const names = serverMode
      ? [
          ...new Set(
            (Array.isArray(db?.brands) ? db.brands : [])
              .map((item) => item?.name)
              .filter(Boolean)
              .concat(brand ? [brand] : []),
          ),
        ]
      : [
          ...new Set(
            filterProducts(products, {
              category,
              part,
              stockOnly,
              min,
              max,
              categoryAliases,
            })
              .map((product) => product.brand)
              .filter(Boolean)
              .concat(brand ? [brand] : []),
          ),
        ]

    return names.sort((first, second) => first.localeCompare(second))
  }, [
    serverMode,
    db,
    brand,
    products,
    category,
    part,
    stockOnly,
    min,
    max,
    categoryAliases,
  ])

  const filtered = useMemo(
    () =>
      serverMode
        ? products
        : filterProducts(products, {
        category,
        brand,
        part,
        stockOnly,
        min,
        max,
        categoryAliases,
        }),
    [products, serverMode, category, brand, part, stockOnly, min, max, categoryAliases],
  )

  const sorted = useMemo(
    () => (serverMode ? filtered : sortProducts(filtered, sort)),
    [filtered, serverMode, sort],
  )

  const pageCount = serverMode
    ? Math.max(1, Number(pagination?.totalPages) || 1)
    : Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = serverMode
    ? Math.min(Number(pagination?.page) || 1, pageCount)
    : Math.min(page, pageCount)
  const visibleProducts = serverMode
    ? sorted
    : sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  function emitFilters(overrides = {}) {
    if (!onFiltersChange) return
    onFiltersChange({
      category,
      brand,
      part,
      stockOnly,
      min,
      max,
      sort,
      ...overrides,
    })
  }

  function selectCategory(nextCategory) {
    setCategory(nextCategory)
    setPage(1)
    emitFilters({ category: nextCategory })
  }

  function resetFilters() {
    const nextCategory = showCategoryChips ? 'All' : initialCategory
    setCategory(nextCategory)
    setBrand('')
    setPart('')
    setStockOnly(false)
    setMin('')
    setMax('')
    setSort('')
    setPage(1)
    setFiltersOpen(false)
    emitFilters({
      category: nextCategory,
      brand: '',
      part: '',
      stockOnly: false,
      min: '',
      max: '',
      sort: '',
    })
  }

  function changePage(nextPage) {
    if (serverMode && onPageChange) {
      onPageChange(nextPage)
    } else {
      setPage(nextPage)
    }
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const activeFilters =
    brand || part || stockOnly || min !== '' || max !== ''

  return (
    <section ref={resultsRef} className="scroll-mt-36" aria-labelledby="catalog-title">
      <div className="bt-section-heading">
        <div>
          {eyebrow ? <p className="bt-eyebrow">{eyebrow}</p> : null}
          <h2 id="catalog-title" className="bt-section-title">
            {title}
          </h2>
        </div>

        {showCategoryChips ? (
          <div className="bt-category-chips bt-scrollbar-none" aria-label="Filter by category">
            {['All', ...chipCategories.map((item) => item.name)].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => selectCategory(name)}
                className={`bt-chip ${category === name ? 'is-active' : ''}`}
                aria-pressed={category === name}
              >
                {name}
                <small>{categoryCounts[name] || 0}</small>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {showFilters ? (
        <>
          <button
            type="button"
            className="bt-filter-trigger"
            onClick={() => setFiltersOpen(true)}
            aria-expanded={filtersOpen}
            aria-controls="catalog-filters"
          >
            <Icon name="filter" size={17} />
            Filters
            {activeFilters ? <span className="bt-filter-dot" /> : null}
          </button>

          <div
            id="catalog-filters"
            className={`bt-filter-bar ${filtersOpen ? 'is-open' : ''}`}
          >
            <div className="bt-filter-mobile-head">
              <b>Filters</b>
              <button type="button" onClick={() => setFiltersOpen(false)}>
                Show results ({serverMode ? Number(pagination?.total) || 0 : sorted.length})
              </button>
            </div>

        <input
          type="number"
          min="0"
          value={min}
          onChange={(event) => {
            const value = event.target.value
            setMin(value)
            setPage(1)
            emitFilters({ min: value })
          }}
          placeholder="Min price"
          aria-label="Minimum price"
          className="bt-field"
        />
        <input
          type="number"
          min="0"
          value={max}
          onChange={(event) => {
            const value = event.target.value
            setMax(value)
            setPage(1)
            emitFilters({ max: value })
          }}
          placeholder="Max price"
          aria-label="Maximum price"
          className="bt-field"
        />
        {partOptions.length > 1 ? (
          <select
            value={part}
            onChange={(event) => {
              const value = event.target.value
              setPart(value)
              setPage(1)
              emitFilters({ part: value })
            }}
            aria-label="Filter by component type"
            className="bt-field"
          >
            {partOptions.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : null}
        <select
          value={brand}
          onChange={(event) => {
            const value = event.target.value
            setBrand(value)
            setPage(1)
            emitFilters({ brand: value })
          }}
          aria-label="Filter by brand"
          className="bt-field"
        >
          <option value="">All brands</option>
          {brandOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <label className="bt-check">
          <input
            type="checkbox"
            checked={stockOnly}
            onChange={(event) => {
              const value = event.target.checked
              setStockOnly(value)
              setPage(1)
              emitFilters({ stockOnly: value })
            }}
          />
          In stock only
        </label>
        <select
          value={sort}
          onChange={(event) => {
            const value = event.target.value
            setSort(value)
            setPage(1)
            emitFilters({ sort: value })
          }}
          aria-label="Sort products"
          className="bt-field"
        >
          {SORT_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" className="bt-reset-button" onClick={resetFilters}>
          <Icon name="x" size={15} />
          Reset
        </button>
        <span className="bt-result-count" aria-live="polite">
          {serverMode ? Number(pagination?.total) || 0 : sorted.length}{' '}
          {(serverMode ? Number(pagination?.total) || 0 : sorted.length) === 1
            ? 'product'
            : 'products'}
        </span>
      </div>
        </>
      ) : null}

      {visibleProducts.length ? (
        <div className="bt-product-grid">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              settings={settings}
            />
          ))}
        </div>
      ) : (
        <div className="bt-empty-state">
          <span>
            <Icon name="search" size={32} />
          </span>
          <h3>No products found</h3>
          <p>{emptyMessage}</p>
          <button type="button" className="bt-reset-button" onClick={resetFilters}>
            Reset filters
          </button>
        </div>
      )}

      {pageCount > 1 ? (
        <nav className="bt-pagination" aria-label="Product pages">
          <button
            type="button"
            onClick={() => changePage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            aria-label="Previous page"
          >
            <Icon name="chevron-left" size={17} />
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map(
            (pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => changePage(pageNumber)}
                className={pageNumber === currentPage ? 'is-active' : ''}
                aria-current={pageNumber === currentPage ? 'page' : undefined}
              >
                {pageNumber}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => changePage(Math.min(pageCount, currentPage + 1))}
            disabled={currentPage === pageCount}
            aria-label="Next page"
          >
            <Icon name="chevron-right" size={17} />
          </button>
        </nav>
      ) : null}
    </section>
  )
}
