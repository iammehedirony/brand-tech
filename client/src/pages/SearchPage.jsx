import { Link, useSearchParams } from 'react-router-dom'
import ProductExplorer from '../components/catalog/ProductExplorer'
import Icon from '../components/ui/Icon'
import { useProductsQuery } from '../hooks/queries/useCatalogResources'

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') || '').trim()
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const productsQuery = useProductsQuery(
    query ? { search: query, page, limit: 20 } : { page: 1, limit: 20 },
  )
  const results = productsQuery.data?.products || []

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Search</b>
      </nav>

      {productsQuery.isLoading && query ? (
        <div className="bt-empty-state" aria-live="polite">Searching products...</div>
      ) : productsQuery.error && query ? (
        <div className="bt-empty-state" role="alert">Could not load search results.</div>
      ) : query ? (
        <ProductExplorer
          key={query}
          products={results}
          db={{ categories: [], settings: {} }}
          settings={{}}
          title={`Results for "${query}"`}
          eyebrow="Search"
          emptyMessage="Try another spelling, a brand name, a category or a product code."
          serverMode
          pagination={productsQuery.data?.meta}
          onPageChange={(nextPage) => {
            const next = new URLSearchParams(searchParams)
            next.set('page', String(nextPage))
            setSearchParams(next)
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
