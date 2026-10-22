import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'

const SHOWROOMS = [
  {
    city: 'Dhaka',
    name: 'Multiplan Center',
    address: 'Level 4, Shop 401, Multiplan Center, New Elephant Road, Dhaka 1205',
    hours: '10:30 AM – 8:00 PM',
    holiday: 'Friday: 3:00 PM – 8:00 PM',
  },
  {
    city: 'Dhaka',
    name: 'IDB Bhaban',
    address: 'Shop 212, IDB Bhaban, Agargaon, Dhaka 1207',
    hours: '10:00 AM – 7:30 PM',
    holiday: 'Friday: 3:00 PM – 7:30 PM',
  },
  {
    city: 'Chattogram',
    name: 'Sanmar Ocean City',
    address: 'Shop 305, Sanmar Ocean City, CDA Avenue, Chattogram 4000',
    hours: '10:30 AM – 8:00 PM',
    holiday: 'Friday: 3:00 PM – 8:00 PM',
  },
]

export default function ShowroomsPage() {
  const { db } = useCatalogQuery()
  const settings = db.settings || {}
  const phone = settings.phone || '+880 1700-000000'
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`

  return (
    <div>
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Showrooms</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Visit us</p>
        <h1>Our showrooms</h1>
        <p>
          See products in person, get advice from our team and pick up your order
          from a BrandTech showroom near you.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SHOWROOMS.map((showroom) => (
          <article
            key={`${showroom.city}-${showroom.name}`}
            className="bt-glass flex h-full flex-col rounded-[20px] p-5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                <Icon name="map-pin" size={22} />
              </span>
              <div className="min-w-0">
                <small className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                  {showroom.city}
                </small>
                <h2 className="mt-0.5 font-display text-lg font-bold tracking-tight">
                  {showroom.name}
                </h2>
              </div>
            </div>

            <p className="mt-3 text-sm leading-6 text-muted">{showroom.address}</p>

            <div className="mt-4 grid gap-2 border-t border-white/[0.08] pt-4 text-[13px]">
              <span className="flex items-start gap-2">
                <Icon name="clock" size={16} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  <b className="block font-medium">{showroom.hours}</b>
                  <small className="text-muted">{showroom.holiday}</small>
                </span>
              </span>
              <a
                href={phoneHref}
                className="flex items-center gap-2 text-[#d1d5db] transition-colors hover:text-primary"
              >
                <Icon name="phone" size={16} className="shrink-0 text-primary" />
                {phone}
              </a>
            </div>

            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <a href={phoneHref} className="bt-button">
                Call showroom
              </a>
              <Link to="/categories" className="bt-button is-light">
                Browse products
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <section className="bt-glass rounded-[20px] p-5 md:p-6">
          <div className="flex items-start gap-3">
            <Icon name="message" size={22} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight">
                Before you visit
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Stock changes throughout the day. Call ahead to confirm that a
                specific product is available at the showroom you plan to visit,
                or place an online order for delivery anywhere in Bangladesh.
              </p>
            </div>
          </div>
        </section>

        <section className="bt-glass rounded-[20px] p-5 md:p-6">
          <div className="flex items-start gap-3">
            <Icon name="truck" size={22} className="mt-0.5 shrink-0 text-primary" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight">
                Shop from home
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Can&apos;t make it to a showroom? Order online and we will deliver
                to your door with the same genuine products and warranty support.
              </p>
              <Link to="/" className="bt-button is-light mt-4">
                Start shopping
                <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
