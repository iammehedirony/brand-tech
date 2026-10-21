import { Link, useSearchParams } from 'react-router-dom'
import ProductExplorer from '../components/catalog/ProductExplorer'
import Icon from '../components/ui/Icon'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getStoreProducts, searchProducts } from '../lib/catalog'

export default function SearchPage() {
  const [searchParams] = useSearchParams()
  const { db } = useCatalogQuery()
  const query = (searchParams.get('q') || '').trim()
  const products = getStoreProducts(db)
  const results = query ? searchProducts(products, query) : []

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Search</b>
      </nav>

      {query ? (
        <ProductExplorer
          key={query}
          products={results}
          db={db}
          settings={db.settings}
          title={`Results for "${query}"`}
          eyebrow="Search"
          emptyMessage="Try another spelling, a brand name, a category or a product code."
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
