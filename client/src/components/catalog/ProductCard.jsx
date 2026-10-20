import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import ProductVisual from './ProductVisual'
import RatingStars from './RatingStars'
import { useCommerce } from '../../hooks/useCommerce'
import {
  getComparingPrice,
  getDiscountPercent,
  getProductRating,
  getSellingPrice,
  getStockState,
  isFlashActive,
  productPath,
} from '../../lib/catalog'
import { formatPrice } from '../../lib/format'

export default function ProductCard({ product, db, settings }) {
  const { addToCart, toggleWishlist, wishlist } = useCommerce()
  const [added, setAdded] = useState(false)
  const price = getSellingPrice(product, settings)
  const compareAt = getComparingPrice(product, settings)
  const discount = getDiscountPercent(product, settings)
  const rating = getProductRating(db, product.id)
  const stock = getStockState(product, settings?.lowStock)
  const flash = isFlashActive(product, settings)
  const badge = flash ? 'Flash' : product.tag
  const wished = wishlist.includes(Number(product.id))
  const outOfStock = stock.tone === 'out'

  useEffect(() => {
    if (!added) return undefined
    const timer = window.setTimeout(() => setAdded(false), 1600)
    return () => window.clearTimeout(timer)
  }, [added])

  function handleAddToCart() {
    if (addToCart(product.id)) setAdded(true)
  }

  return (
    <article className="bt-product-card">
      <div className="relative">
        <Link to={productPath(product)} aria-label={`View ${product.name}`}>
          <ProductVisual product={product} />
        </Link>
        {badge ? (
          <span className={`bt-card-badge ${flash ? 'is-flash' : ''}`}>{badge}</span>
        ) : null}
        {discount ? (
          <span className="bt-card-discount">-{discount}%</span>
        ) : null}
        <button
          type="button"
          className={`bt-card-wish ${wished ? 'is-active' : ''}`}
          aria-label={
            wished
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wished}
          onClick={() => toggleWishlist(product.id)}
        >
          <Icon
            name="heart"
            size={17}
            fill={wished ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      <div className="bt-card-brand">{product.brand || '\u00a0'}</div>
      <h3 className="bt-card-title">
        <Link to={productPath(product)}>{product.name}</Link>
      </h3>

      <div className="bt-card-rating">
        {rating.count ? (
          <RatingStars
            rating={rating.average}
            count={rating.count}
            showValue
            size={12}
          />
        ) : (
          <span className="text-[11px] text-muted">No reviews yet</span>
        )}
      </div>

      <div className="bt-card-price">
        <b>{formatPrice(price, settings?.currency)}</b>
        {compareAt > price ? (
          <s>{formatPrice(compareAt, settings?.currency)}</s>
        ) : null}
      </div>

      <div className={`bt-card-stock ${stock.tone === 'out' ? 'is-out' : ''}`}>
        {stock.label}
      </div>

      <button
        type="button"
        className="bt-card-action"
        disabled={outOfStock}
        onClick={handleAddToCart}
      >
        {outOfStock ? 'Unavailable' : added ? 'Added to cart' : 'Add to cart'}
        <Icon name={added ? 'check' : 'cart'} size={16} />
      </button>
    </article>
  )
}
