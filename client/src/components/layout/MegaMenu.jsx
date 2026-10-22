import { Link } from 'react-router-dom'
import { categoryPath } from '../../data/navigation'
import { subcategoriesForCategory } from '../../data/productTaxonomy'

function categoryLink(category, params = {}) {
  const query = new URLSearchParams(params).toString()
  return `${categoryPath(category.name)}${query ? `?${query}` : ''}`
}

export default function MegaMenu({ category, products, left, onMouseEnter, onNavigate }) {
  const categoryProducts = products.filter((product) => product.cat === category.name)
  const partCounts = new Map()
  const brands = new Map()

  for (const product of categoryProducts) {
    if (product.part) {
      partCounts.set(product.part, (partCounts.get(product.part) || 0) + 1)
    }
    if (product.brand) brands.set(product.brand, (brands.get(product.brand) || 0) + 1)
  }

  const children = Array.isArray(category.children) ? category.children : []
  const subcategories = children.length
    ? children.map((child) => ({
        label: child.name,
        value: String(child.id),
        to: categoryPath(child),
        count: child._count?.products ?? 0,
      }))
    : subcategoriesForCategory(category)
  const navigationItems = subcategories.length
    ? subcategories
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
              to={
                item.to ||
                categoryLink(category, item.value ? { part: item.value } : {})
              }
              onClick={onNavigate}
            >
              {item.label}{' '}
              <small>
                {item.to
                  ? item.count
                  : item.value
                    ? partCounts.get(item.value) || 0
                    : categoryProducts.length}
              </small>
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
