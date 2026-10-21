import { Link } from 'react-router-dom'
import ProductExplorer from '../components/catalog/ProductExplorer'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { getOfferProducts } from '../lib/catalog'

export default function OffersPage() {
  const { db } = useCatalogQuery()
  const products = getOfferProducts(db)

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Offers</b>
      </nav>

      <h1 className="sr-only">Current offers</h1>

      <ProductExplorer
        products={products}
        db={db}
        settings={db.settings}
        title="Current offers"
        eyebrow="Offers"
        emptyMessage="No products are on offer right now. Check back soon."
      />
    </div>
  )
}
