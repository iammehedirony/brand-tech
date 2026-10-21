import { getSellingPrice } from '../../lib/catalog'
import { READY_BUILDS } from '../../data/builderConstants'
import {
  formatTaka,
  readyBuildParts,
} from '../../lib/builder'

export default function ReadyBuilds({
  products,
  settings,
  onLoad,
  onAddToCart,
}) {
  return (
    <section className="bt-builder-auto">
      <h3>Ready-made builds</h3>
      <p>Pick a build and load it in one click. You can change any part after that.</p>

      <div className="bt-builder-gallery">
        {READY_BUILDS.map((build) => {
          const parts = readyBuildParts(build, products)
          const total = parts.reduce(
            (sum, item) => sum + getSellingPrice(item.product, settings),
            0,
          )
          const outOfStock = parts.some(
            (item) => Number(item.product.stock) <= 0,
          )

          return (
            <article className="bt-builder-gallery-card" key={build.id}>
              <b>{build.name}</b>
              <small>{build.note}</small>
              <div className="bt-builder-gallery-price">
                {formatTaka(total, settings?.currency || '৳')}
              </div>
              <small>
                {parts.length} parts
                {outOfStock ? (
                  <span className="bt-builder-stock-warning">
                    {' '}
                    some parts are out of stock
                  </span>
                ) : null}
              </small>
              <div className="bt-builder-inline-actions">
                <button
                  type="button"
                  className="bt-builder-btn"
                  onClick={() => onLoad(build)}
                >
                  Load build
                </button>
                <button
                  type="button"
                  className="bt-builder-btn is-light"
                  onClick={() => onAddToCart(build)}
                >
                  Add to cart
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
