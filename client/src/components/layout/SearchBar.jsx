import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../ui/Icon'
import ProductVisual from '../catalog/ProductVisual'
import { useProductsQuery } from '../../hooks/queries/useCatalogResources'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import {
  getComparingPrice,
  getSellingPrice,
  getStockState,
  productPath,
} from '../../lib/catalog'
import { formatPrice } from '../../lib/format'

const SUGGESTION_LIMIT = 10
const DEBOUNCE_MS = 200

export default function SearchBar({ className = '' }) {
  const [searchParams] = useSearchParams()
  const activeQuery = searchParams.get('q') || ''

  return (
    <SearchBarInner
      key={activeQuery}
      initialQuery={activeQuery}
      className={className}
    />
  )
}

function SearchBarInner({ initialQuery, className = '' }) {
  const navigate = useNavigate()
  const { db } = useCatalogQuery()
  const [term, setTerm] = useState(initialQuery)
  const [debouncedTerm, setDebouncedTerm] = useState(initialQuery.trim())
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  useEffect(() => {
    const trimmed = term.trim()
    const timer = window.setTimeout(() => setDebouncedTerm(trimmed), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [term])

  useEffect(() => {
    if (!open) return undefined
    function handlePointerDown(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  const filters = useMemo(
    () => ({ search: debouncedTerm, page: 1, limit: SUGGESTION_LIMIT }),
    [debouncedTerm],
  )
  const liveQuery = useProductsQuery(filters, {
    enabled: open && Boolean(debouncedTerm),
    placeholderData: undefined,
  })
  const results = liveQuery.data?.products || []
  const total = liveQuery.data?.meta?.total ?? results.length
  const showSuggestions = open && Boolean(term.trim())
  const currency = db.settings?.currency

  function handleSubmit(event) {
    event.preventDefault()
    const nextQuery = term.trim()
    setOpen(false)
    navigate(nextQuery ? `/search?q=${encodeURIComponent(nextQuery)}` : '/search')
  }

  function handleChange(event) {
    setTerm(event.target.value)
    setOpen(true)
  }

  return (
    <form
      role="search"
      ref={wrapperRef}
      onSubmit={handleSubmit}
      className={`relative flex min-w-0 flex-1 items-stretch ${className}`}
    >
      <label htmlFor="storefront-search" className="sr-only">
        Search products
      </label>
      <input
        id="storefront-search"
        value={term}
        onChange={handleChange}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        type="search"
        placeholder="Search laptops, GPUs, monitors..."
        autoComplete="off"
        aria-expanded={showSuggestions}
        aria-controls="storefront-search-suggestions"
        className="h-[43px] min-w-0 flex-1 rounded-l-full border border-r-0 border-white/[0.16] bg-white/[0.09] px-5 text-sm text-white outline-none transition placeholder:text-[#9a9ca3] focus:border-primary/70 focus-visible:outline-none"
      />
      <button
        type="submit"
        aria-label="Search products"
        className="grid h-[43px] w-[54px] shrink-0 place-items-center rounded-r-full bg-brand-gradient text-white shadow-glow transition hover:brightness-110"
      >
        <Icon name="search" size={20} />
      </button>

      {showSuggestions ? (
        <div id="storefront-search-suggestions" className="bt-search-suggest">
          <div className="bt-search-suggest-head">
            <span>
              {liveQuery.isFetching && !results.length
                ? 'Searching products...'
                : `Showing ${results.length} out of ${total} products`}
            </span>
            <Link
              to={`/search?q=${encodeURIComponent(term.trim())}`}
              onClick={() => setOpen(false)}
            >
              View All
            </Link>
          </div>

          {liveQuery.error ? (
            <div className="bt-search-suggest-empty" role="alert">
              Could not load search suggestions.
            </div>
          ) : results.length ? (
            <div className="bt-search-suggest-list">
              {results.map((product) => {
                const price = getSellingPrice(product)
                const compareAt = getComparingPrice(product)
                const stock = getStockState(product)
                return (
                  <Link
                    key={product.id}
                    to={productPath(product)}
                    className="bt-search-suggest-item"
                    onClick={() => setOpen(false)}
                  >
                    <ProductVisual product={product} iconSize={26} />
                    <span className="bt-search-suggest-info">
                      <b>{product.name}</b>
                      <span className="bt-search-suggest-price">
                        <b>{formatPrice(price, currency)}</b>
                        {compareAt > price ? (
                          <s>{formatPrice(compareAt, currency)}</s>
                        ) : null}
                      </span>
                    </span>
                    <span
                      className={`bt-search-stock ${
                        stock.tone === 'out' ? 'is-out' : ''
                      }`}
                    >
                      {stock.label}
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : liveQuery.isFetching ? null : (
            <div className="bt-search-suggest-empty">
              No products found for &ldquo;{debouncedTerm}&rdquo;.
            </div>
          )}
        </div>
      ) : null}
    </form>
  )
}
