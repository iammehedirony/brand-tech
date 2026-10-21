import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { categoryPath } from '../../data/navigation'
import { getApiErrorMessage } from '../../lib/apiError'
import Icon from '../ui/Icon'

const AUTOPLAY_MS = 6000
const SWIPE_THRESHOLD = 45

function bannerTarget(link) {
  const value = String(link || '').trim()
  if (!value) return ''
  if (/^https?:\/\//i.test(value) || value.startsWith('//')) return value
  if (value.startsWith('/')) return value
  if (value === 'PC Builder') return '/builder'
  if (value === 'Offers') return '/offers'
  if (value === 'Track Order') return '/support/track-order'
  return categoryPath(value)
}

function isExternal(target) {
  return /^(https?:)?\/\//i.test(target)
}

function slideList(banners) {
  return (Array.isArray(banners) ? banners : [])
    .filter((banner) => banner && banner.active !== false)
    .filter((banner) => Boolean(banner.image || banner.imageUrl))
    .slice()
    .sort((first, second) => Number(first.order) - Number(second.order))
}

export default function HeroCarousel({
  banners,
  isLoading = false,
  error = null,
  onRetry,
}) {
  const slides = slideList(banners)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)
  const touchStart = useRef(null)
  const suppressClick = useRef(false)
  const currentIndex = slides.length ? activeIndex % slides.length : 0

  useEffect(() => {
    if (slides.length < 2 || paused) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, AUTOPLAY_MS)

    return () => window.clearInterval(timer)
  }, [slides.length, paused])

  function goTo(index) {
    if (!slides.length) return
    setActiveIndex((index + slides.length) % slides.length)
  }

  function goNext() {
    goTo(currentIndex + 1)
  }

  function goPrevious() {
    goTo(currentIndex - 1)
  }

  function handleTouchStart(event) {
    const touch = event.touches[0]
    if (!touch) return
    touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchMove(event) {
    const start = touchStart.current
    const touch = event.touches[0]
    if (!start || !touch) return
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      setDragOffset(Math.max(-70, Math.min(70, deltaX)))
    }
  }

  function handleTouchEnd(event) {
    const start = touchStart.current
    const touch = event.changedTouches[0]
    touchStart.current = null
    setDragOffset(0)
    if (!start || !touch) return

    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) <= Math.abs(deltaY)) {
      return
    }

    suppressClick.current = true
    window.setTimeout(() => {
      suppressClick.current = false
    }, 400)

    if (deltaX < 0) goNext()
    else goPrevious()
  }

  function handleKeyDown(event) {
    if (slides.length < 2) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goNext()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goPrevious()
    }
  }

  function handleSlideClick(event) {
    if (suppressClick.current) {
      event.preventDefault()
      suppressClick.current = false
    }
  }

  if (isLoading) {
    return (
      <section
        className="bt-hero-carousel"
        aria-busy="true"
        aria-label="Loading featured banners"
      >
        <div className="bt-hero-skeleton">
          <span className="sr-only">Loading featured banners...</span>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="bt-hero-carousel">
        <div className="bt-hero-state" role="alert">
          <span className="bt-hero-state-icon">
            <Icon name="alert" size={22} />
          </span>
          <h2>Banners could not load</h2>
          <p>{getApiErrorMessage(error, 'Please try again in a moment.')}</p>
          {onRetry ? (
            <button type="button" className="bt-button" onClick={onRetry}>
              <Icon name="refresh" size={15} />
              Try again
            </button>
          ) : null}
        </div>
      </section>
    )
  }

  if (!slides.length) {
    return (
      <section className="bt-hero-carousel">
        <div className="bt-hero-state">
          <span className="bt-hero-state-icon">
            <Icon name="sparkles" size={22} />
          </span>
          <h2>New offers are on the way</h2>
          <p>There are no featured banners right now. Browse the store for this week&apos;s deals.</p>
          <Link to="/offers" className="bt-button">
            Shop offers
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      </section>
    )
  }

  const hasMultiple = slides.length > 1

  return (
    <section
      className="bt-hero-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="bt-hero-viewport"
        style={dragOffset ? { transform: `translateX(${dragOffset * 0.3}px)` } : undefined}
      >
        {slides.map((banner, index) => {
          const active = index === currentIndex
          const target = bannerTarget(banner.link || banner.linkUrl)
          const alt = banner.title || `Banner ${index + 1}`
          const image = (
            <img
              src={banner.image || banner.imageUrl}
              alt={alt}
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              draggable="false"
            />
          )

          return (
            <div
              key={banner.id || `${image.props.src}-${index}`}
              className={`bt-hero-slide${active ? ' is-active' : ''}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
              aria-hidden={active ? undefined : 'true'}
            >
              {target ? (
                isExternal(target) ? (
                  <a
                    href={target}
                    className="bt-hero-link"
                    target="_blank"
                    rel="noreferrer"
                    tabIndex={active ? 0 : -1}
                    onClick={handleSlideClick}
                  >
                    {image}
                  </a>
                ) : (
                  <Link
                    to={target}
                    className="bt-hero-link"
                    tabIndex={active ? 0 : -1}
                    onClick={handleSlideClick}
                  >
                    {image}
                  </Link>
                )
              ) : (
                <div className="bt-hero-link">{image}</div>
              )}
            </div>
          )
        })}
      </div>

      {hasMultiple ? (
        <>
          <button
            type="button"
            className="bt-hero-arrow is-previous"
            onClick={goPrevious}
            aria-label="Previous banner"
          >
            <Icon name="chevron-left" size={20} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            className="bt-hero-arrow is-next"
            onClick={goNext}
            aria-label="Next banner"
          >
            <Icon name="chevron-right" size={20} strokeWidth={2.2} />
          </button>

          <div className="bt-hero-dots" role="group" aria-label="Choose a banner">
            {slides.map((slide, index) => (
              <button
                key={slide.id || `dot-${index}`}
                type="button"
                onClick={() => goTo(index)}
                className={index === currentIndex ? 'is-active' : ''}
                aria-label={`Show banner ${index + 1}`}
                aria-current={index === currentIndex ? 'true' : undefined}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  )
}
