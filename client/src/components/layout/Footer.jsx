import { Link } from 'react-router-dom'
import {
  categoryPath,
  getStoreCategories,
  isRootCategory,
} from '../../data/navigation'
import { useCatalogQuery } from '../../hooks/queries/useCatalogQuery'
import BrandLockup from './BrandLockup'

const MAX_FOOTER_CATEGORIES = 6

const SUPPORT_LINKS = [
  { label: 'Return policy', to: '/return-policy' },
  { label: 'Warranty policy', to: '/warranty-policy' },
  { label: 'Showrooms', to: '/showrooms' },
]

export default function Footer() {
  const { db } = useCatalogQuery()
  const settings = db.settings || {}
  const phone = settings.phone || '+880 1700-000000'
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`
  const storeCategories = getStoreCategories(db)
  const rootCategories = storeCategories.filter(isRootCategory)
  const shopCategories = (
    rootCategories.length ? rootCategories : storeCategories
  ).slice(0, MAX_FOOTER_CATEGORIES)

  return (
    <footer className="mt-[30px] bg-[#080809] pb-[18px] pt-[22px] text-[13px] text-[#e5e7eb] sm:pb-5 sm:pt-[30px]">
      <div className="bt-shell grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-x-3 min-[960px]:grid-cols-[1.4fr_1fr_1fr_1.1fr] min-[960px]:gap-5">
        <div className="sm:col-span-2 min-[960px]:col-span-1">
          <BrandLockup variant="footer" className="mb-2" />
          <p className="max-w-md leading-6 text-[#c5c7ce]">
            Computers, components and networking gear for Bangladesh, with genuine
            warranty and honest prices.
          </p>
        </div>

        <div>
          <h4 className="mb-2 font-semibold text-white">Shop</h4>
          {shopCategories.map((category) => (
            <Link
              key={category.id || category.name}
              className="block py-0.5 text-[#d1d5db] transition-colors hover:text-primary"
              to={categoryPath(category)}
            >
              {category.name}
            </Link>
          ))}
        </div>

        <div>
          <h4 className="mb-2 font-semibold text-white">Support</h4>
          {SUPPORT_LINKS.map((link) => (
            <Link
              key={link.to}
              className="block py-0.5 text-[#d1d5db] transition-colors hover:text-primary"
              to={link.to}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div>
          <h4 className="mb-2 font-semibold text-white">Visit</h4>
          <p>
            {settings.address || 'Dhaka, Bangladesh'}
            <br />
            <a className="text-[#d1d5db] transition-colors hover:text-primary" href={phoneHref}>
              {phone}
            </a>
          </p>
        </div>
      </div>

      <div className="bt-shell mt-5 border-t border-[#34343a] pt-3.5 text-center text-xs text-[#c5c7ce]">
        &copy; 2026 BrandTech International
      </div>
    </footer>
  )
}
