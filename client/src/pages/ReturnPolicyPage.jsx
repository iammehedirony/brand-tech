import { Link } from 'react-router-dom'
import Icon from '../components/ui/Icon'
import { useCatalogQuery } from '../hooks/queries/useCatalogQuery'

const SECTIONS = [
  {
    title: 'Return window',
    body: 'You can request a return within 7 calendar days of receiving your order. The product must be unused, in the same condition you received it, and complete with all original accessories, manuals, cables and packaging.',
  },
  {
    title: 'What can be returned',
    items: [
      'Unused products in their original condition and packaging.',
      'Products with an intact serial number and all included accessories.',
      'Wrong, damaged or defective items reported within the allowed time.',
      'Orders with a valid invoice or order number.',
    ],
  },
  {
    title: 'What cannot be returned',
    items: [
      'Products damaged after delivery through accident, liquid, heat or physical impact.',
      'Opened software, digital licenses and activated subscriptions.',
      'Consumable items and products with broken security seals.',
      'Custom-built PCs and special-order items, unless they arrive damaged or faulty.',
      'Products missing the original box, accessories or invoice.',
    ],
  },
  {
    title: 'Damaged or incorrect items',
    body: 'Please inspect your order as soon as it arrives. If the box is damaged, take photos before opening it and contact us within 48 hours of delivery. Keep the product and all packaging until we confirm the next step.',
  },
  {
    title: 'How to request a return',
    items: [
      'Call or message us with your order number and the reason for the return.',
      'Share clear photos or a short video of the product and its packaging.',
      'Wait for our team to confirm the return and provide the drop-off instructions.',
      'Do not send the product back before your return has been approved.',
    ],
  },
  {
    title: 'Refunds and exchanges',
    body: 'Approved returns are inspected within 3 business days. Refunds are issued to the original payment method within 7 to 10 business days after approval. Cash-on-delivery orders are refunded through bank transfer or mobile wallet. Exchanges depend on stock availability, and any price difference is adjusted at the time of exchange.',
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

export default function ReturnPolicyPage() {
  const { db } = useCatalogQuery()
  const settings = db.settings || {}
  const phone = settings.phone || '+880 1700-000000'
  const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`

  return (
    <div>
      <nav className="bt-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <b>Return policy</b>
      </nav>

      <div className="bt-page-heading">
        <p className="bt-eyebrow">Support</p>
        <h1>Return policy</h1>
        <p>
          We want you to shop with confidence. Read the details below before
          starting a return so we can process it quickly.
        </p>
      </div>

      <div className="grid gap-4">
        {SECTIONS.map((section) => (
          <PolicySection key={section.title} {...section} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[20px] border border-primary/30 bg-primary/10 p-5">
        <Icon name="phone" size={22} className="text-primary" />
        <div className="min-w-0 flex-1">
          <b className="block text-sm">Need help with a return?</b>
          <span className="text-xs text-muted">
            Contact our support team and keep your order number ready.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={phoneHref} className="bt-button">
            Call {phone}
          </a>
          <Link to="/showrooms" className="bt-button is-light">
            Find a showroom
          </Link>
        </div>
      </div>
    </div>
  )
}
