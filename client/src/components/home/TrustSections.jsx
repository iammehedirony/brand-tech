import { Link } from 'react-router-dom'
import Icon from '../ui/Icon'
import RatingStars from '../catalog/RatingStars'
import { categoryPath } from '../../data/navigation'
import { formatNumber } from '../../lib/format'

const WHY_ITEMS = [
  [
    'shield',
    'Genuine products',
    'Original products with the manufacturer or distributor warranty.',
  ],
  [
    'truck',
    'Delivery across Bangladesh',
    'Order tracking from the moment you place your order.',
  ],
  [
    'cpu',
    'PC build help',
    'Use the PC Builder, or ask us to check that your parts fit.',
  ],
  [
    'user',
    'Real support',
    'Talk to us by phone or WhatsApp before and after you buy.',
  ],
]

const PERKS = [
  ['truck', 'Nationwide delivery', 'Dhaka in 24 hours'],
  ['shield', 'Official warranty', 'Genuine products only'],
  ['card', 'Easy payment', 'bKash, Nagad, card, EMI'],
  ['headphones', 'Support', '10am to 9pm, every day'],
]

export default function TrustSections({ db, settings, productCount, brandCount }) {
  const reviewCards = db.reviews
    .filter((review) => review.status !== 'Hidden' && Number(review.rating) >= 4)
    .slice(-8)
    .map((review) => ({
      name: review.user,
      text: review.text,
      rating: Number(review.rating),
      product: db.products.find((product) => product.id === review.pid)?.name,
    }))

  const testimonialCards = db.testimonials
    .filter((item) => item.active !== false)
    .map((item) => ({
      name: `${item.name}${item.city ? `, ${item.city}` : ''}`,
      text: item.text,
      rating: Number(item.rating) || 5,
      product: '',
    }))

  const testimonials = [...testimonialCards, ...reviewCards]
  const faqs = db.faqs
    .filter((faq) => faq.active !== false)
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))

  const stats = [
    [`${formatNumber(settings.statCustomers || 0)}+`, 'Happy customers'],
    [`${formatNumber(settings.statOrders || 0)}+`, 'Orders delivered'],
    [formatNumber(productCount), 'Products in store'],
    [formatNumber(brandCount), 'Trusted brands'],
  ]

  return (
    <>
      <section className="bt-stats" aria-label="Store statistics">
        {stats.map(([value, label]) => (
          <div className="bt-stat" key={label}>
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </section>

      <section>
        <div className="bt-section-heading">
          <h2 className="bt-section-title">Why choose us</h2>
        </div>
        <div className="bt-why-grid">
          {WHY_ITEMS.map(([icon, title, description]) => (
            <div className="bt-why-card" key={title}>
              <Icon name={icon} size={24} />
              <b>{title}</b>
              <span>{description}</span>
            </div>
          ))}
        </div>
      </section>

      {testimonials.length ? (
        <section>
          <div className="bt-section-heading">
            <h2 className="bt-section-title">What customers say</h2>
          </div>
          <div className="bt-testimonial-strip bt-scrollbar-none">
            {testimonials.map((testimonial, index) => (
              <div className="bt-testimonial" key={`${testimonial.name}-${index}`}>
                <RatingStars rating={testimonial.rating} size={15} />
                <p>{testimonial.text}</p>
                <b>{testimonial.name}</b>
                {testimonial.product ? <small>{testimonial.product}</small> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {faqs.length ? (
        <section>
          <div className="bt-section-heading">
            <h2 className="bt-section-title">Frequently asked questions</h2>
          </div>
          <div className="bt-faq">
            {faqs.map((faq) => (
              <details key={faq.id}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
            <p className="bt-faq-links">
              <Link to="/support/return-policy">Return policy</Link>
              <span>·</span>
              <Link to="/support/warranty-policy">Warranty policy</Link>
            </p>
          </div>
        </section>
      ) : null}

      <section className="bt-promo-grid" aria-label="Featured promotions">
        <div className="bt-promo-card">
          <h3>Gaming Week</h3>
          <p>Up to ৳12,000 off graphics cards and monitors.</p>
          <Link className="bt-button" to={categoryPath('Gaming')}>
            Shop gaming
          </Link>
        </div>
        <div className="bt-promo-card">
          <h3>Office Laptop Deals</h3>
          <p>Warranty-backed laptops for work and study.</p>
          <Link className="bt-button" to={categoryPath('Laptop')}>
            Shop laptops
          </Link>
        </div>
      </section>

      <section className="bt-perks" aria-label="Shopping benefits">
        {PERKS.map(([icon, title, description]) => (
          <div className="bt-perk" key={title}>
            <Icon name={icon} size={27} />
            <div>
              <b>{title}</b>
              <span>{description}</span>
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
