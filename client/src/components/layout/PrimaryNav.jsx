import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { categoryPath, getStoreCategories } from '../../data/navigation'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import { getStoreProducts } from '../../lib/catalog'
import MegaMenu from './MegaMenu'

const linkBase =
  'shrink-0 whitespace-nowrap border-b-[3px] border-transparent px-3.5 py-3 text-[13px] font-medium text-[#ddd] transition-colors hover:border-primary hover:text-primary max-sm:px-2.5 max-sm:py-[9px] max-sm:text-xs'

export default function PrimaryNav() {
  const { db } = useCatalogQuery()
  const navRef = useRef(null)
  const closeTimer = useRef(null)
  const [megaCategory, setMegaCategory] = useState(null)
  const [megaLeft, setMegaLeft] = useState(8)
  const categories = getStoreCategories(db)
  const products = getStoreProducts(db)

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  function cancelClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }

  function closeMega() {
    cancelClose()
    setMegaCategory(null)
  }

  function scheduleClose() {
    cancelClose()
    closeTimer.current = setTimeout(() => {
      setMegaCategory(null)
      closeTimer.current = null
    }, 250)
  }

  function openMega(event, category) {
    if (!window.matchMedia('(min-width: 761px)').matches) return
    const nav = navRef.current
    if (!nav) return

    cancelClose()

    const navRect = nav.getBoundingClientRect()
    const linkRect = event.currentTarget.getBoundingClientRect()
    const panelWidth = Math.min(440, navRect.width - 16)
    const nextLeft = Math.max(
      8,
      Math.min(linkRect.left - navRect.left, navRect.width - panelWidth - 8),
    )

    setMegaLeft(nextLeft)
    setMegaCategory(category)
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) closeMega()
  }

  return (
    <nav
      ref={navRef}
      className="bt-no-print relative border-t border-white/[0.06] bg-[rgba(10,10,13,0.55)] backdrop-blur-[16px]"
      onMouseLeave={scheduleClose}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === 'Escape') closeMega()
      }}
    >
      <div className="bt-shell bt-scrollbar-none flex gap-0.5 overflow-x-auto">
        {categories.map((category) => {
          const isOpen = megaCategory?.name === category.name

          return (
            <NavLink
              key={category.id || category.name}
              to={categoryPath(category.name)}
              aria-haspopup="true"
              aria-expanded={isOpen}
              aria-controls={isOpen ? 'primary-mega-menu' : undefined}
              onMouseEnter={(event) => openMega(event, category)}
              onFocus={(event) => openMega(event, category)}
              className={({ isActive }) => `${linkBase} ${isActive ? 'border-primary text-primary' : ''}`}
            >
              {category.name}
            </NavLink>
          )
        })}

        <NavLink
          to="/builder"
          onMouseEnter={closeMega}
          onFocus={closeMega}
          className={({ isActive }) =>
            `mx-1 my-1.5 shrink-0 whitespace-nowrap rounded-full border-0 bg-brand-gradient px-4 py-1.5 text-[13px] font-medium text-white shadow-glow transition hover:brightness-110 ${
              isActive ? 'brightness-110' : ''
            }`
          }
        >
          PC Builder
        </NavLink>

        <NavLink
          to="/offers"
          onMouseEnter={closeMega}
          onFocus={closeMega}
          className={({ isActive }) => `${linkBase} ${isActive ? 'border-primary text-primary' : ''}`}
        >
          Offers
        </NavLink>

        <NavLink
          to="/support/track-order"
          onMouseEnter={closeMega}
          onFocus={closeMega}
          className={({ isActive }) => `${linkBase} ${isActive ? 'border-primary text-primary' : ''}`}
        >
          Track Order
        </NavLink>
      </div>

      {megaCategory ? (
        <MegaMenu
          category={megaCategory}
          products={products}
          left={megaLeft}
          onMouseEnter={cancelClose}
          onNavigate={closeMega}
        />
      ) : null}
    </nav>
  )
}
