import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { categoryPath } from '../../data/navigation'
import Icon from '../ui/Icon'

function bannerTarget(link) {
  const value = String(link || '').trim()
  if (value.startsWith('/')) return value
  if (value === 'PC Builder') return '/builder'
  if (value === 'Offers') return '/offers'
  if (value === 'Track Order') return '/support/track-order'
  if (value) return categoryPath(value)
  return '/'
}

export default function HeroCarousel({ banners }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const slides = banners.length ? banners : []

  useEffect(() => {
    if (slides.length < 2) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, 6500)

    return () => window.clearInterval(timer)
  }, [slides.length])

  if (!slides.length) {
    return (
      <section className="bt-store-hero">
        <div className="bt-hero-copy">
          <h1>Build the PC you actually want.</h1>
          <p>
            Pick every part, see the total as you go, and order it all from one
            trusted Bangladeshi retailer.
          </p>
          <Link to="/builder" className="bt-button">
            Start PC Builder
            <Icon name="arrow-right" size={17} />
          </Link>
        </div>
        <div className="bt-store-rig" aria-hidden="true">
          <div className="bt-tower" />
          <div className="bt-hero-badge">
            <div>
              <b>-15%</b>
              <span>GPU deals</span>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const banner = slides[activeIndex % slides.length]
  const target = bannerTarget(banner.link)

  return (
    <section className="bt-store-hero">
      <div className="bt-hero-copy animate-slide" key={banner.id || activeIndex}>
        <h1>{banner.title}</h1>
        <p>{banner.text}</p>
        <div className="bt-hero-actions">
          {banner.btn ? (
            <Link to={target} className="bt-button">
              {banner.btn}
              <Icon name="arrow-right" size={17} />
            </Link>
          ) : null}
          <Link to="/offers" className="bt-button is-ghost">
            Shop offers
          </Link>
        </div>
        {slides.length > 1 ? (
          <div className="bt-hero-dots" aria-label="Choose banner">
            {slides.map((slide, index) => (
              <button
                key={slide.id || index}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={index === activeIndex ? 'is-active' : ''}
                aria-label={`Show banner ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
              />
            ))}
          </div>
        ) : null}
      </div>

      <div className="bt-store-rig">
        {banner.logo ? (
          <img src={banner.logo} alt="" className="bt-hero-logo" loading="eager" fetchPriority="high" />
        ) : (
          <>
            <div className="bt-tower" aria-hidden="true" />
            <div className="bt-hero-badge" aria-hidden="true">
              <div>
                <b>-15%</b>
                <span>GPU deals</span>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
