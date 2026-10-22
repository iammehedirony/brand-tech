import { Link } from 'react-router-dom'
import { categoryPath } from '../../data/navigation'
import { productCategoryNames } from '../../lib/catalog'

function categoryLink(category, params = {}) {
  const query = new URLSearchParams(params).toString()
  return `${categoryPath(category)}${query ? `?${query}` : ''}`
}

function categoryNames(category) {
  const names = new Set()
  const queue = [category]

  while (queue.length) {
    const current = queue.shift()
    if (!current?.name || names.has(current.name)) continue
    names.add(current.name)
    if (Array.isArray(current.children)) queue.push(...current.children)
  }

  return names
}

function productsInCategories(products, names) {
  return products.filter((product) =>
    productCategoryNames(product).some((name) => names.has(name)),
  )
}

export default function MegaMenu({ category, products, left, onMouseEnter, onNavigate }) {
  const categoryProducts = productsInCategories(products, categoryNames(category))
  const brands = new Map()

  for (const product of categoryProducts) {
    if (product.brand) brands.set(product.brand, (brands.get(product.brand) || 0) + 1)
  }

  const children = Array.isArray(category.children) ? category.children : []
  const navigationItems = children.length
    ? children.map((child) => ({
        label: child.name,
        value: String(child.id),
        to: categoryPath(child),
        count:
          child._count?.products ??
          productsInCategories(products, categoryNames(child)).length,
      }))
    : [{ label: `All ${category.name}`, value: '' }]

  const linkedBrands = new Set(
    (category.brands || []).map((brand) => brand.name),
  )
  const topBrands = [...brands.entries()]
    .filter(([brand]) => !linkedBrands.size || linkedBrands.has(brand))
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
          {navigationItems.map((item) => (
            <Link
              key={item.value || 'all'}
              className="bt-mega-link"
              to={item.to || categoryPath(category)}
              onClick={onNavigate}
            >
              {item.label}{' '}
              <small>{item.to ? item.count : categoryProducts.length}</small>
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
