import { Link } from 'react-router-dom'
import { categoryPath } from '../../data/navigation'

function categoryLink(category, params = {}) {
  const query = new URLSearchParams(params).toString()
  return `${categoryPath(category.name)}${query ? `?${query}` : ''}`
}

export default function MegaMenu({ category, products, left, onMouseEnter, onNavigate }) {
  const categoryProducts = products.filter((product) => product.cat === category.name)
  const parts = new Map()
  const brands = new Map()

  for (const product of categoryProducts) {
    if (product.part) parts.set(product.part, (parts.get(product.part) || 0) + 1)
    if (product.brand) brands.set(product.brand, (brands.get(product.brand) || 0) + 1)
  }

  const topBrands = [...brands.entries()]
    .sort((first, second) => second[1] - first[1])
    .slice(0, 6)

  return (
    <div
      id="primary-mega-menu"
      className="bt-mega"
      style={{ left }}
      onMouseEnter={onMouseEnter}
      aria-label={`${category.name} menu`}
    >
      <div className="bt-mega-grid">
        <div>
          <h4>{category.name}</h4>
          <Link className="bt-mega-link" to={categoryLink(category)} onClick={onNavigate}>
            All {category.name} <small>{categoryProducts.length}</small>
          </Link>
          {[...parts.entries()].map(([part, count]) => (
            <Link
              key={part}
              className="bt-mega-link"
              to={categoryLink(category, { part })}
              onClick={onNavigate}
            >
              {part} <small>{count}</small>
            </Link>
          ))}
        </div>

        <div>
          <h4>Top brands</h4>
          {topBrands.length ? (
            topBrands.map(([brand, count]) => (
              <Link
                key={brand}
                className="bt-mega-link"
                to={categoryLink(category, { brand })}
                onClick={onNavigate}
              >
                {brand} <small>{count}</small>
              </Link>
            ))
          ) : (
            <small className="bt-mega-empty">No brands yet</small>
          )}
        </div>
      </div>
    </div>
  )
}
