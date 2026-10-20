import { Link, useLocation } from 'react-router-dom'
import { useCommerce } from '../../hooks/useCommerce'
import Icon from '../ui/Icon'

const items = [
  { key: 'home', to: '/', label: 'Home', icon: 'home' },
  { key: 'categories', to: '/categories', label: 'Categories', icon: 'grid' },
  { key: 'builder', to: '/builder', label: 'Builder', icon: 'cpu' },
  { key: 'cart', to: '/cart', label: 'Cart', icon: 'cart' },
  { key: 'account', to: '/account', label: 'Account', icon: 'user' },
]

function isItemActive(key, pathname) {
  if (key === 'home') return pathname === '/'
  if (key === 'categories') return pathname === '/categories' || pathname.startsWith('/c/')
  if (key === 'builder') return pathname.startsWith('/builder') || pathname.startsWith('/b/')
  if (key === 'cart') return pathname === '/cart'
  if (key === 'account') return pathname === '/account'
  return false
}

export default function MobileNav() {
  const { pathname } = useLocation()
  const { cartCount } = useCommerce()

  return (
    <nav
      aria-label="Mobile navigation"
      className="bn fixed inset-x-0 bottom-0 z-[48] flex border-t border-white/10 bg-[rgba(14,14,17,0.92)] px-1 pb-[calc(6px+env(safe-area-inset-bottom,0px))] pt-1.5 backdrop-blur-[20px] min-[761px]:hidden"
    >
      {items.map((item) => {
        const active = isItemActive(item.key, pathname)
        const count = item.key === 'cart' ? cartCount : undefined

        return (
          <Link
            key={item.key}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            aria-label={count === undefined ? item.label : `${item.label}, ${count} items`}
            className={`relative flex flex-1 flex-col items-center gap-0.5 py-1 text-[10px] transition-colors ${
              active ? 'text-primary' : 'text-[#a5a8b0]'
            }`}
          >
            <Icon name={item.icon} size={22} />
            <span>{item.label}</span>
            {count === undefined ? null : (
              <i className="absolute left-[56%] top-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-primary px-1 text-[10px] font-bold not-italic leading-none text-white">
                {count}
              </i>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
