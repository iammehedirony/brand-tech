import { Link } from 'react-router-dom'
import SectionHeading from '../ui/SectionHeading'

export default function BrandMarquee({ brands, title = 'Shop by brand' }) {
  if (!brands.length) return null

  const groupItems = brands.length < 6
    ? Array.from({ length: 4 }, () => brands).flat()
    : brands

  return (
    <section className="mt-4">
      <SectionHeading title={title} />
      <div className="bt-brand-marquee">
        <div className="bt-brand-track">
          {[0, 1].map((group) => (
            <div
              className="bt-brand-group"
              key={group}
              aria-hidden={group === 1 ? 'true' : undefined}
            >
              {groupItems.map((brand, index) => (
                <Link
                  key={`${brand.id || brand.name}-${index}`}
                  to={`/search?q=${encodeURIComponent(brand.name)}`}
                  className="bt-brand-pill"
                  tabIndex={group === 1 ? -1 : undefined}
                >
                  {brand.logo ? (
                    <img src={brand.logo} alt="" loading="lazy" />
                  ) : (
                    <span>{brand.name}</span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
