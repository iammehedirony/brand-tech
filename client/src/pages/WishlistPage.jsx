import { Link } from 'react-router-dom'
import ProductCard from '../components/catalog/ProductCard'
import Icon from '../components/ui/Icon'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'

export default function WishlistPage() {
  const { db } = useCatalogQuery()
  const { wishlistProducts } = useCart()
  const settings = db.settings || {}

  if (!wishlistProducts.length) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="heart" size={30} />
        </span>
        <h1>Your wishlist is empty</h1>
        <p>Tap the heart on a product to save it for later.</p>
        <Link to="/categories" className="bt-button">
          Browse products
          <Icon name="arrow-right" size={17} />
        </Link>
      </section>
    )
  }

  return (
    <div className="bt-catalog">
      <div className="bt-page-heading">
        <p className="bt-eyebrow">Saved products</p>
        <h1>Your wishlist</h1>
        <p>
          {wishlistProducts.length} saved product
          {wishlistProducts.length === 1 ? '' : 's'}. Add them to your cart when
          you are ready.
        </p>
      </div>

      <div className="bt-product-grid">
        {wishlistProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            db={db}
            settings={settings}
          />
        ))}
      </div>
    </div>
  )
}
