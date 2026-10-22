import { Link, useSearchParams } from 'react-router-dom'
import ProductExplorer from '../components/catalog/ProductExplorer'
import Icon from '../components/ui/Icon'
import { useProductsQuery } from '../hooks/queries/useCatalogResources'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'

const SORT_MAP = {
  nw: 'newest',
  pl: 'price_asc',
  ph: 'price_desc',
  az: 'name_asc',
  dc: 'discount',
}

function valueOrUndefined(value) {
  return value === '' || value === null ? undefined : value
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { db, isLoading: isCatalogLoading } = useCatalogQuery()
  const query = (searchParams.get('q') || '').trim()
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const categoryParam = searchParams.get('category') || ''
  const brandParam = searchParams.get('brand') || ''
  const min = searchParams.get('minPrice') || ''
  const max = searchParams.get('maxPrice') || ''
  const stockOnly = searchParams.get('stockOnly') === 'true'
  const sort = searchParams.get('sort') || ''

  const categories = db.categories || []
  const brands = db.brands || []
  const selectedCategory = categories.find(
    (item) => item.name === categoryParam || item.slug === categoryParam,
  )
  const selectedBrand = brands.find(
    (item) => item.name === brandParam || item.slug === brandParam,
  )
  const initialCategory = selectedCategory?.name || categoryParam || 'All'
  const initialBrand = selectedBrand?.name || brandParam
  const apiCategory = selectedCategory?.slug
  const apiBrand = selectedBrand?.slug

  const productsQuery = useProductsQuery(
    query
      ? {
          search: query,
          page,
          limit: 20,
          category: valueOrUndefined(apiCategory),
          brand: valueOrUndefined(apiBrand),
          minPrice: valueOrUndefined(min),
          maxPrice: valueOrUndefined(max),
          stockOnly: stockOnly ? true : undefined,
          sort: SORT_MAP[sort] || undefined,
        }
      : { page: 1, limit: 20 },
  )
  const results = productsQuery.data?.products || []
  const facets = productsQuery.data?.facets
  const categoryCounts = facets
    ? { ...facets.categoryCounts, All: facets.total }
    : categories.reduce((counts, item) => {
        counts[item.name] = Number(item._count?.products) || 0
        return counts
      }, {})

  function updateParams(updates, { resetPage = true } = {}) {
    const next = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value === '' || value === false || value == null) next.delete(key)
      else next.set(key, String(value))
    }
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Search</b>
      </nav>

      {query && (productsQuery.isLoading || isCatalogLoading) ? (
        <div className="bt-empty-state" aria-live="polite">Searching products...</div>
      ) : query && productsQuery.error ? (
        <div className="bt-empty-state" role="alert">Could not load search results.</div>
      ) : query ? (
        <ProductExplorer
          key={`${query}|${isCatalogLoading ? 'loading' : 'ready'}`}
          products={results}
          db={db}
          settings={db.settings}
          title={`Results for "${query}"`}
          eyebrow="Search"
          initialCategory={initialCategory}
          initialBrand={initialBrand}
          initialStockOnly={stockOnly}
          initialMin={min}
          initialMax={max}
          initialSort={sort}
          categoryCounts={categoryCounts}
          rootCategoriesOnly
          emptyMessage="Try another spelling, a brand name, a category or a product code."
          serverMode
          pagination={productsQuery.data?.meta}
          onPageChange={(nextPage) => updateParams({ page: nextPage }, { resetPage: false })}
          onFiltersChange={(filters) => {
            updateParams({
              category: filters.category === 'All' ? '' : filters.category,
              brand: filters.brand,
              minPrice: filters.min,
              maxPrice: filters.max,
              stockOnly: filters.stockOnly ? 'true' : '',
              sort: filters.sort,
            })
          }}
        />
      ) : (
        <div className="bt-empty-state">
          <span>
            <Icon name="search" size={32} />
          </span>
          <h1>Search products</h1>
          <p>
            Use the search field in the header to find laptops, components,
            monitors and accessories.
          </p>
          <Link to="/categories" className="bt-button">
            Browse categories
            <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      )}
    </div>
  )
}
