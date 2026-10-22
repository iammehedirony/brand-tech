import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'

export default function BrandMarquee({
  brands,
  eyebrow = 'Browse the store',
  title = 'Shop by brand',
}) {
  if (!brands.length) return null

  const visibleBrands = brands.slice(0, 12)

  return (
    <section aria-label={title}>
      <div className="bt-section-heading">
        <div>
          <p className="bt-eyebrow">{eyebrow}</p>
          <h2 className="bt-section-title">{title}</h2>
        </div>
        <Link to="/brands" className="bt-button is-light">
          See all brands
          <Icon name="arrow-right" size={15} />
        </Link>
      </div>

      <div className="bt-brands-row">
        {visibleBrands.map((brand) => (
          <Link
            key={brand.id || brand.name}
            to={`/search?q=${encodeURIComponent(brand.name)}`}
            className="bt-brand-cell"
            title={`Shop ${brand.name}`}
          >
            {brand.logo ? (
              <img src={brand.logo} alt={brand.name} loading="lazy" />
            ) : (
              <span>{brand.name}</span>
            )}
          </Link>
        ))}
      </div>
    </section>
  )
}
