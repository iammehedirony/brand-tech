import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getStoreProducts } from '../lib/catalog'
import { getApiErrorMessage } from '../lib/apiError'

export default function BrandsPage() {
  const { db, isLoading, error } = useCatalogQuery()
  const products = getStoreProducts(db)
  const brands = (Array.isArray(db.brands) ? db.brands : [])
    .slice()
    .sort((first, second) => first.name.localeCompare(second.name))

  const counts = products.reduce((result, product) => {
    if (product.brand) {
      result[product.brand] = (result[product.brand] || 0) + 1
    }
    return result
  }, {})

  if (isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading brands...</div>
  }

  if (error) {
    return (
      <div className="bt-empty-state" role="alert">
        <h1>Could not load brands</h1>
        <p>{getApiErrorMessage(error, 'Please try again shortly.')}</p>
      </div>
    )
  }

  if (!brands.length) {
    return <div className="bt-empty-state">No brands available yet.</div>
  }

  return (
    <section>
      <div className="mb-5">
        <p className="bt-eyebrow">Browse the store</p>
        <h1 className="bt-section-title">All brands</h1>
        <p className="mt-3 text-sm text-muted">
          Browse every brand available in the store.
        </p>
      </div>

      <div className="bt-brand-page-grid">
        {brands.map((brand) => {
          const productCount = counts[brand.name] || 0

          return (
            <Link
              key={brand.id || brand.name}
              to={`/search?q=${encodeURIComponent(brand.name)}`}
              className="bt-brand-card"
            >
              <span className="bt-brand-card-mark">
                {brand.logo ? (
                  <img src={brand.logo} alt="" loading="lazy" />
                ) : (
                  brand.name.slice(0, 2).toUpperCase()
                )}
              </span>
              <span className="bt-brand-card-copy">
                <b>{brand.name}</b>
                <small>
                  {productCount} {productCount === 1 ? 'product' : 'products'}
                </small>
              </span>
              <Icon
                name="chevron-right"
                size={17}
                className="bt-brand-card-arrow"
              />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
