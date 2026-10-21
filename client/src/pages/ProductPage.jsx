import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import ProductCard from '../components/catalog/ProductCard'
import {
  getComparingPrice,
  getDiscountPercent,
  getSellingPrice,
  getSimilarProducts,
  getStockState,
  getStoreProducts,
} from '../lib/catalog'
import { formatPrice } from '../lib/format'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { useProductQuery } from '../hooks/queries/useCatalogResources'
import { categoryPath } from '../data/navigation'

const DETAIL_TABS = [
  ['description', 'Description'],
  ['specification', 'Specification'],
]

function ProductDetail({ product, db }) {
  const navigate = useNavigate()
  const { addToCart, toggleWishlist, wishlist, cartLines } = useCart()
  const settings = db.settings || {}
  const price = getSellingPrice(product)
  const compareAt = getComparingPrice(product)
  const discount = getDiscountPercent(product)
  const stock = getStockState(product, settings.lowStock)
  const similar = getSimilarProducts(getStoreProducts(db), product)
  const features = String(product.features || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const images = Array.isArray(product.images) ? product.images : []
  const specifications = Array.isArray(product.specifications)
    ? product.specifications
    : []
  const regularPrice = Number(product.old) || Number(product.price) || 0
  const monthlyPayment = Math.round(regularPrice / 12)
  const [activeTab, setActiveTab] = useState('description')
  const [imageIndex, setImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [payment, setPayment] = useState('cash')
  const [actionNote, setActionNote] = useState('')
  const outOfStock = Number(product.stock) <= 0
  const activeImage = images[Math.min(imageIndex, images.length - 1)]
  const wished = wishlist.includes(Number(product.id))

  useEffect(() => {
    const previousTitle = document.title
    const meta = document.querySelector('meta[name="description"]')
    const previousDescription = meta?.getAttribute('content')
    const description = String(product.desc || product.features || '')
      .replace(/\s+/g, ' ')
      .slice(0, 155)

    document.title = `${product.name} | BrandTech International`
    if (meta && description) meta.setAttribute('content', description)

    return () => {
      document.title = previousTitle
      if (meta && previousDescription !== null) {
        meta.setAttribute('content', previousDescription)
      }
    }
  }, [product])

  function handleAddToCart() {
    if (addToCart(product.id, quantity)) {
      setActionNote(`${quantity} item(s) added to your cart.`)
    } else {
      setActionNote('This product is out of stock.')
    }
  }

  function handleBuyNow() {
    const inCart = cartLines.some((line) => line.id === Number(product.id))
    if (addToCart(product.id, quantity) || inCart) {
      navigate('/checkout')
    } else {
      setActionNote('This product is out of stock.')
    }
  }

  function handleWishlist() {
    const saved = toggleWishlist(product.id)
    setActionNote(saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.')
  }

  async function copyProductLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setActionNote('Product link copied.')
    } catch {
      setActionNote('Copy the address from your browser to share this product.')
    }
  }

  function updateQuantity(amount) {
    setQuantity((current) =>
      Math.min(Math.max(1, current + amount), Math.max(1, Number(product.stock))),
    )
  }

  return (
    <div className="bt-catalog">
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to={categoryPath(product.cat)}>{product.cat}</Link>
        {product.brand ? (
          <>
            <span>/</span>
            <Link to={`/search?q=${encodeURIComponent(product.brand)}`}>
              {product.brand}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <b>{product.name}</b>
      </nav>

      <div className="bt-pdp-grid">
        <div className="bt-pdp-media">
          <div className="bt-pdp-visual">
            {activeImage ? (
              <img src={activeImage} alt={product.name} />
            ) : (
              <Icon
                name={product.icon || 'pc'}
                size={120}
                strokeWidth={1}
              />
            )}
            {discount ? <span className="bt-card-discount">-{discount}%</span> : null}
          </div>
          {images.length > 1 ? (
            <div className="bt-pdp-thumbs">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={index === imageIndex ? 'is-active' : ''}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="bt-pdp-summary">
          <h1>{product.name}</h1>
          <div className="bt-pdp-chips">
            <span>
              Price: <b>{formatPrice(price, settings.currency)}</b>
              {compareAt > price ? (
                <s>{formatPrice(compareAt, settings.currency)}</s>
              ) : null}
            </span>
            {compareAt > price ? (
              <span>
                Regular price: <b>{formatPrice(compareAt, settings.currency)}</b>
              </span>
            ) : null}
            <span>
              Status: <b>{stock.label}</b>
            </span>
            <span>
              Product code: <b>{product.code || `BT-${product.id}`}</b>
            </span>
            {product.brand ? (
              <span>
                Brand: <b>{product.brand}</b>
              </span>
            ) : null}
            {product.warranty ? (
              <span>
                Warranty: <b>{product.warranty}</b>
              </span>
            ) : null}
          </div>

          {!outOfStock && Number(product.stock) < Number(settings.lowStock) ? (
            <div className="bt-alert-line">
              Hurry, only {product.stock} left in stock
            </div>
          ) : null}

          {features.length ? (
            <>
              <h2 className="bt-pdp-subtitle">Key features</h2>
              <ul className="bt-feature-list">
                {features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </>
          ) : null}

          <div className="bt-payment-options">
            <button
              type="button"
              className={payment === 'cash' ? 'is-active' : ''}
              onClick={() => setPayment('cash')}
            >
              <i />
              <span>
                <b>{formatPrice(price, settings.currency)}</b>
                {compareAt > price ? (
                  <s>{formatPrice(compareAt, settings.currency)}</s>
                ) : null}
                <small>Cash discount price · Online / cash payment</small>
              </span>
            </button>
            <button
              type="button"
              className={payment === 'emi' ? 'is-active' : ''}
              onClick={() => setPayment('emi')}
            >
              <i />
              <span>
                <b>{formatPrice(monthlyPayment, settings.currency)}/month</b>
                <small>
                  Regular price: {formatPrice(regularPrice, settings.currency)} · EMI
                  up to 12 months
                </small>
              </span>
            </button>
          </div>

          <div className="bt-pdp-actions">
            <div className="bt-quantity" aria-label="Quantity">
              <button
                type="button"
                onClick={() => updateQuantity(-1)}
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
              >
                −
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() => updateQuantity(1)}
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= Number(product.stock)}
              >
                +
              </button>
            </div>
            <button
              type="button"
              className="bt-button"
              disabled={outOfStock}
              onClick={handleBuyNow}
            >
              Buy now
            </button>
            <button
              type="button"
              className="bt-button is-light"
              disabled={outOfStock}
              onClick={handleAddToCart}
            >
              Add to cart
            </button>
            <button
              type="button"
              className={`bt-icon-button ${wished ? 'is-active' : ''}`}
              aria-label={
                wished ? 'Remove from wishlist' : 'Add to wishlist'
              }
              aria-pressed={wished}
              onClick={handleWishlist}
            >
              <Icon
                name="heart"
                size={19}
                fill={wished ? 'currentColor' : 'none'}
              />
            </button>
            <button
              type="button"
              className="bt-icon-button"
              aria-label="Copy product link"
              onClick={copyProductLink}
            >
              <Icon name="copy" size={18} />
            </button>
          </div>
          {actionNote ? (
            <p className="bt-action-note" role="status">
              {actionNote}
            </p>
          ) : null}
        </div>
      </div>

      <div
        className="bt-pdp-tabs bt-scrollbar-none"
        role="tablist"
        aria-label="Product details"
      >
        {DETAIL_TABS.map(([id, label]) => (
          <button
            type="button"
            key={id}
            id={`tab-${id}`}
            role="tab"
            aria-selected={activeTab === id}
            aria-controls={`panel-${id}`}
            className={`bt-pdp-tab${activeTab === id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="bt-pdp-panel" id="pdetails">
        {activeTab === 'description' ? (
          <div
            role="tabpanel"
            id="panel-description"
            aria-labelledby="tab-description"
          >
            <h2>Description</h2>
            <p className="whitespace-pre-line">
              {product.desc || 'No description yet.'}
            </p>
          </div>
        ) : (
          <div
            role="tabpanel"
            id="panel-specification"
            aria-labelledby="tab-specification"
          >
            <h2>Specifications</h2>
            {specifications.length ? (
              <div className="bt-spec-table">
                {specifications.map((group, groupIndex) => (
                  <div className="bt-spec-group" key={`${group.group}-${groupIndex}`}>
                    <h3>{group.group}</h3>
                    {group.items.map((item, index) => (
                      <div className="bt-spec-row" key={`${item.label}-${index}`}>
                        <span>{item.label}</span>
                        <em>{item.value}</em>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <p>No specifications yet.</p>
            )}
          </div>
        )}
      </section>

      <section className="bt-pdp-panel" id="psim">
        <h2>Similar products</h2>
        {similar.length ? (
          <div className="bt-product-grid">
            {similar.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                settings={settings}
              />
            ))}
          </div>
        ) : (
          <p>No similar products yet.</p>
        )}
      </section>
    </div>
  )
}

export default function ProductPage() {
  const { productId } = useParams()
  const { db } = useCatalogQuery()
  const productQuery = useProductQuery(productId?.replace(/^\d+-/, ''))
  const product = productQuery.data

  if (productQuery.isLoading) {
    return <div className="bt-empty-state" aria-live="polite">Loading product...</div>
  }

  if (productQuery.error || !product) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="tag" size={32} />
        </span>
        <h1>Product not found</h1>
        <p>This product does not exist or is no longer available.</p>
        <Link to="/categories" className="bt-button">
          Browse products
          <Icon name="arrow-right" size={17} />
        </Link>
      </section>
    )
  }

  return <ProductDetail key={product.id} product={product} db={db} />
}
