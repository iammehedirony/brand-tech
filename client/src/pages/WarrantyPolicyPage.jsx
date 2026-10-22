import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'

const SECTIONS = [
  {
    title: 'Warranty coverage',
    body: 'Every product we sell carries the warranty offered by its manufacturer or local distributor. The warranty period and service terms are shown on the product page and on the invoice. Keep your invoice safe, as it is required for every warranty claim.',
  },
  {
    title: 'What is covered',
    items: [
      'Manufacturing defects that appear during normal use.',
      'Hardware faults covered by the manufacturer warranty period.',
      'Products that stop working under the conditions described in the warranty terms.',
      'Replacement or repair according to the manufacturer service policy.',
    ],
  },
  {
    title: 'What is not covered',
    items: [
      'Physical damage, cracks, dents or broken connectors.',
      'Liquid damage, corrosion, overheating or electrical surge damage.',
      'Damage caused by incorrect installation, overclocking or unsupported modifications.',
      'Repairs attempted by an unauthorised service centre.',
      'Software, operating system, virus and data-related issues.',
      'Consumable parts such as batteries, fans, cables and thermal paste where the warranty excludes them.',
    ],
  },
  {
    title: 'How to make a claim',
    items: [
      'Contact us with your invoice, order number and product serial number.',
      'Describe the problem and share photos or a short video where possible.',
      'Our team will check the warranty status and guide you to the right service centre.',
      'Bring the product with all accessories and the original invoice for inspection.',
    ],
  },
  {
    title: 'Service and turnaround',
    body: 'Warranty claims are handled by the brand service centre or our support team, depending on the product. Repair or replacement timelines vary by brand and parts availability. We will keep you updated once the service centre has inspected the product.',
  },
  {
    title: 'Important notes',
    items: [
      'Warranty does not automatically mean a replacement; the service centre decides between repair and replacement.',
      'Delivery charges for sending an item to a service centre may apply unless the fault is covered by the service policy.',
      'Products purchased outside BrandTech are not covered by our warranty support.',
      'Warranty terms may differ between brands and product categories.',
    ],
  },
]

function PolicySection({ title, body, items }) {
  return (
    <section className="bt-glass rounded-[20px] p-5 md:p-6">
      <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
      {body ? (
        <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
      ) : null}
      {items?.length ? (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

export default function WarrantyPolicyPage() {
  const { db } = useCatalogQuery()
  const settings = db.settings || {}
  const phone = settings.phone || '+880 1700-000000'
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`

  return (
    <div>
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Warranty policy</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Support</p>
        <h1>Warranty policy</h1>
        <p>
          Genuine products with official warranty support. Here is how coverage
          works and what to do if something goes wrong.
        </p>
      </div>

      <div className="grid gap-4">
        {SECTIONS.map((section) => (
          <PolicySection key={section.title} {...section} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[20px] border border-primary/30 bg-primary/10 p-5">
        <Icon name="shield" size={22} className="text-primary" />
        <div className="min-w-0 flex-1">
          <b className="block text-sm">Ready to make a warranty claim?</b>
          <span className="text-xs text-muted">
            Keep your invoice and serial number ready when you contact us.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={phoneHref} className="bt-button">
            Call {phone}
          </a>
          <Link to="/showrooms" className="bt-button is-light">
            Visit a showroom
          </Link>
        </div>
      </div>
    </div>
  )
}
