import { Link } from 'react-router-dom'
import ProductVisual from '../components/catalog/ProductVisual'
import Icon from '../components/ui/Icon'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import { productPath } from '../lib/catalog'
import { formatPrice } from '../lib/format'

export default function CartPage() {
  const { db } = useCatalogQuery()
  const {
    cartLines,
    cartItemCount,
    subtotal,
    updateCartQuantity,
    removeFromCart,
  } = useCart()
  const currency = db.settings?.currency
  const unavailable = cartLines.some(
    (line) => line.stock <= 0 || line.requestedQuantity > line.stock,
  )

  if (!cartLines.length) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="cart" size={30} />
        </span>
        <h1>Your cart is empty</h1>
        <p>Add a product to get started.</p>
        <Link to="/categories" className="bt-button">
          Browse products
          <Icon name="arrow-right" size={17} />
        </Link>
      </section>
    )
  }

  return (
    <div className="bt-commerce-page">
      <div className="bt-page-heading">
        <p className="bt-eyebrow">Shopping cart</p>
        <h1>Your cart</h1>
        <p>
          {cartItemCount} item{cartItemCount === 1 ? '' : 's'} ready for checkout.
        </p>
      </div>

      <div className="bt-commerce-grid">
        <section className="bt-panel">
          <div className="bt-panel-heading">
            <h2>Cart items</h2>
            <Link to="/categories" className="bt-inline-link">
              Continue shopping
            </Link>
          </div>

          <div className="bt-cart-lines">
            {cartLines.map((line) => (
              <article className="bt-line-item" key={line.id}>
                <Link to={productPath(line.product)} className="bt-line-visual">
                  <ProductVisual product={line.product} iconSize={42} />
                </Link>

                <div className="bt-line-info">
                  <h3>
                    <Link to={productPath(line.product)}>
                      {line.product.name}
                    </Link>
                  </h3>
                  <p>
                    {line.product.brand || 'BrandTech'} ·{' '}
                    {formatPrice(line.price, currency)} each
                  </p>
                  {line.stock <= 0 ? (
                    <p className="bt-line-warning">Out of stock</p>
                  ) : line.requestedQuantity > line.stock ? (
                    <p className="bt-line-warning">
                      Only {line.stock} available. Reduce the quantity to
                      continue.
                    </p>
                  ) : null}

                  <div className="bt-cart-controls">
                    <div className="bt-stepper" aria-label="Quantity">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={line.quantity <= 1}
                        onClick={() =>
                          updateCartQuantity(line.id, line.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={
                          line.stock <= 0 || line.quantity >= line.stock
                        }
                        onClick={() =>
                          updateCartQuantity(line.id, line.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="bt-text-button"
                      onClick={() => removeFromCart(line.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="bt-line-total">
                  {formatPrice(line.lineTotal, currency)}
                </div>
              </article>
            ))}
          </div>
        </section>

        <aside className="bt-panel bt-summary-card">
          <h2>Order summary</h2>
          <div className="bt-summary-row">
            <span>
              Subtotal ({cartItemCount} item{cartItemCount === 1 ? '' : 's'})
            </span>
            <b>{formatPrice(subtotal, currency)}</b>
          </div>
          <div className="bt-summary-row">
            <span>Delivery</span>
            <span>Calculated at checkout</span>
          </div>
          <div className="bt-summary-total">
            <span>Total</span>
            <b>{formatPrice(subtotal, currency)}</b>
          </div>

          {unavailable ? (
            <p className="bt-form-error" role="status">
              Update the highlighted quantities before checkout.
            </p>
          ) : null}

          {unavailable ? (
            <button type="button" className="bt-button is-block" disabled>
              Checkout
            </button>
          ) : (
            <Link to="/checkout" className="bt-button is-block">
              Proceed to checkout
              <Icon name="arrow-right" size={17} />
            </Link>
          )}

          <p className="bt-summary-note">
            Free delivery on qualifying orders. Final delivery charge is based
            on your district.
          </p>
        </aside>
      </div>
    </div>
  )
}
