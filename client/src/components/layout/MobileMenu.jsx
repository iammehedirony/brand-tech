import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { categoryPath, categoryTree, getStoreCategories } from '../../data/navigation'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import { getStoreProducts } from '../../lib/catalog'
import BrandLockup from './BrandLockup'
import Icon from '../ui/Icon'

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

function brandsForCategory(category, products) {
  const linked = (category.brands || []).filter((brand) => brand?.name)
  if (linked.length) {
    return linked.slice().sort((first, second) => first.name.localeCompare(second.name))
  }

  const names = categoryNames(category)
  const brands = new Set()

  for (const product of products) {
    if (!product.brand) continue
    const inCategory = (product.categories || []).some((item) => names.has(item.name))
    if (inCategory) brands.add(product.brand)
  }

  return [...brands].sort((first, second) => first.localeCompare(second))
    .map((name) => ({ name }))
}

export default function MobileMenu({ onClose }) {
  const { db } = useCatalogQuery()
  const { pathname } = useLocation()
  const closeRef = useRef(null)
  const [openCategory, setOpenCategory] = useState(null)
  const categories = categoryTree(getStoreCategories(db))
  const products = getStoreProducts(db)
  const initialPathname = useRef(pathname)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  useEffect(() => {
    if (pathname !== initialPathname.current) onClose()
  }, [pathname, onClose])

  return createPortal(
    <div id="bt-mobile-menu" className="bt-mmenu-root">
      <button
        type="button"
        className="bt-mmenu-overlay"
        aria-label="Close menu"
        onClick={onClose}
      />

      <aside className="bt-mmenu" aria-label="Store categories">
        <div className="bt-mmenu-top">
          <BrandLockup variant="menu" className="bt-mmenu-brand" onClick={onClose} />
          <button
            ref={closeRef}
            type="button"
            className="bt-mmenu-icon"
            aria-label="Close menu"
            onClick={onClose}
          >
            <Icon name="x" size={21} />
          </button>
        </div>

        <div className="bt-mmenu-body">
          {categories.map((category) => {
            const isOpen = openCategory === category.name
            const children = Array.isArray(category.children) ? category.children : []
            const brands = isOpen ? brandsForCategory(category, products) : []

            return (
              <div key={category.id || category.name} className="bt-mmenu-category">
                <div className="bt-mmenu-row">
                  <Link to={categoryPath(category)} onClick={onClose}>
                    {category.name}
                  </Link>
                  <button
                    type="button"
                    className={`bt-mmenu-plus${isOpen ? ' is-open' : ''}`}
                    aria-label={`${isOpen ? 'Hide' : 'Show'} ${category.name} details`}
                    aria-expanded={isOpen}
                    onClick={() => setOpenCategory(isOpen ? null : category.name)}
                  >
                    <Icon name="plus" size={15} />
                  </button>
                </div>

                {isOpen ? (
                  <div className="bt-mmenu-panel">
                    <p className="bt-mmenu-label">Subcategories</p>
                    {children.length ? (
                      <div className="bt-mmenu-sub">
                        {children.map((child) => (
                          <Link
                            key={child.id || child.name}
                            to={categoryPath(child)}
                            onClick={onClose}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <Link
                        className="bt-mmenu-empty"
                        to={categoryPath(category)}
                        onClick={onClose}
                      >
                        All {category.name}
                      </Link>
                    )}

                    <p className="bt-mmenu-label">Brands</p>
                    {brands.length ? (
                      <div className="bt-mmenu-brands">
                        {brands.map((brand) => (
                          <Link
                            key={brand.id || brand.name}
                            to={`${categoryPath(category)}?brand=${encodeURIComponent(brand.name)}`}
                            onClick={onClose}
                          >
                            {brand.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <span className="bt-mmenu-empty">No brands yet</span>
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </aside>
    </div>,
    document.body,
  )
}
