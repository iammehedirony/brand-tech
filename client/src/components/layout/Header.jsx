import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import BrandLockup from './BrandLockup'
import MobileMenu from './MobileMenu'
import SearchBar from './SearchBar'
import Icon from '../ui/Icon'

function ActionLink({ to, icon, label, count }) {
  return (
    <Link
      to={to}
      aria-label={count === undefined ? label : `${label}, ${count} items`}
      className="relative flex shrink-0 items-center gap-1.5 text-[13px] text-white transition-colors hover:text-primary"
    >
      <Icon name={icon} size={20} />
      <span className="hidden min-[641px]:block">{label}</span>
      {count === undefined ? null : (
        <i className="absolute -top-2 left-3 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-primary px-1 text-[10px] font-bold not-italic leading-none text-white">
          {count}
        </i>
      )}
    </Link>
  )
}

export default function Header() {
  const { db, theme, toggleTheme } = useCatalogQuery()
  const { cartCount, wishlistCount } = useCart()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const phone = db.settings?.phone || '+880 1700-000000'
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`

  return (
    <header className="relative z-[60] border-b border-white/[0.08] bg-[rgba(10,10,13,0.7)] backdrop-blur-[20px] backdrop-saturate-150">
      <div className="bt-shell flex flex-wrap items-center gap-2.5 py-2 min-[641px]:flex-nowrap md:gap-5 md:py-3.5">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? 'bt-mobile-menu' : undefined}
          onClick={() => setMenuOpen(true)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition-colors hover:text-primary min-[761px]:hidden"
        >
          <Icon name="menu" size={21} />
        </button>

        <BrandLockup />

        <SearchBar className="order-3 basis-full min-[641px]:order-none min-[641px]:mx-auto min-[641px]:max-w-[620px] min-[641px]:basis-auto" />

        <div className="ml-auto flex items-center gap-1.5 md:ml-0 md:gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition-colors hover:text-primary"
          >
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={20} />
          </button>

          <ActionLink to="/account" icon="user" label="Account" />
          <ActionLink to="/wishlist" icon="heart" label="Wishlist" count={wishlistCount} />
          <ActionLink to="/cart" icon="cart" label="Cart" count={cartCount} />

          <a
            href={phoneHref}
            className="hidden items-center gap-2 border-l border-[#444] pl-4 leading-tight min-[961px]:flex"
          >
            <Icon name="phone" size={20} className="text-primary" />
            <span>
              <small className="block text-[10px] text-[#aaa]">Call us</small>
              <b className="text-[13px] font-semibold text-white">{phone}</b>
            </span>
          </a>
        </div>
      </div>

      {menuOpen ? <MobileMenu onClose={closeMenu} /> : null}
    </header>
  )
}
