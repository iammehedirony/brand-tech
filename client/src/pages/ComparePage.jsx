import { Link } from 'react-router-dom'
import ProductVisual from '../components/catalog/ProductVisual'
import Icon from '../components/ui/Icon'
import { useCart } from '../hooks/useCart'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'
import {
  getComparingPrice,
  getSellingPrice,
  getStockState,
  parseSpecs,
  productPath,
} from '../lib/catalog'
import { formatPrice } from '../lib/format'

function buildSpecRows(products) {
  const rows = new Map()

  products.forEach((product, productIndex) => {
    parseSpecs(product.specs).forEach((group) => {
      group.rows.forEach(([label, value]) => {
        if (!label) return
        if (!rows.has(label)) {
          rows.set(label, Array(products.length).fill('—'))
        }
        rows.get(label)[productIndex] = value || '—'
      })
    })
  })

  return [...rows.entries()]
}

export default function ComparePage() {
  const { db } = useCatalogQuery()
  const { compareProducts, toggleCompare, addToCart } = useCart()
  const settings = db.settings || {}
  const currency = settings.currency
  const specRows = buildSpecRows(compareProducts)

  if (!compareProducts.length) {
    return (
      <section className="bt-empty-state">
        <span>
          <Icon name="compare" size={30} />
        </span>
        <h1>Nothing to compare yet</h1>
        <p>Open a product and tap Compare to add up to four products.</p>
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
        <p className="bt-eyebrow">Product comparison</p>
        <h1>Compare products</h1>
        <p>
          Prices, stock, warranty and specifications side by side. You can add
          up to four products.
        </p>
      </div>

      <div className="bt-compare-scroll">
        <table className="bt-compare-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              {compareProducts.map((product) => (
                <th scope="col" key={product.id}>
                  <div className="bt-compare-product">
                    <Link to={productPath(product)}>
                      <ProductVisual product={product} iconSize={42} />
                    </Link>
                    <Link to={productPath(product)}>{product.name}</Link>
                    <button
                      type="button"
                      className="bt-text-button"
                      onClick={() => toggleCompare(product.id)}
                    >
                      Remove
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Price</th>
              {compareProducts.map((product) => {
                const price = getSellingPrice(product, settings)
                const compareAt = getComparingPrice(product, settings)
                return (
                  <td key={product.id}>
                    <b className="bt-compare-price">
                      {formatPrice(price, currency)}
                    </b>
                    {compareAt > price ? (
                      <s>{formatPrice(compareAt, currency)}</s>
                    ) : null}
                  </td>
                )
              })}
            </tr>
            <tr>
              <th scope="row">Brand</th>
              {compareProducts.map((product) => (
                <td key={product.id}>{product.brand || '—'}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Category</th>
              {compareProducts.map((product) => (
                <td key={product.id}>{product.cat || '—'}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Availability</th>
              {compareProducts.map((product) => {
                const stock = getStockState(product, settings.lowStock)
                return (
                  <td
                    key={product.id}
                    className={stock.tone === 'out' ? 'is-out' : ''}
                  >
                    {stock.label}
                  </td>
                )
              })}
            </tr>
            <tr>
              <th scope="row">Warranty</th>
              {compareProducts.map((product) => (
                <td key={product.id}>{product.warranty || '—'}</td>
              ))}
            </tr>
            {specRows.map(([label, values]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {values.map((value, index) => (
                  <td key={`${label}-${compareProducts[index].id}`}>{value}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Add to cart</th>
              {compareProducts.map((product) => (
                <td key={product.id}>
                  <button
                    type="button"
                    className="bt-button is-light is-small"
                    disabled={Number(product.stock) <= 0}
                    onClick={() => addToCart(product.id)}
                  >
                    <Icon name="cart" size={15} />
                    {Number(product.stock) <= 0 ? 'Unavailable' : 'Add'}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
