import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductVisual from '../catalog/ProductVisual'
import Icon from '../ui/Icon'
import {
  getComparingPrice,
  getSellingPrice,
  productPath,
} from '../../lib/catalog'
import { formatPrice } from '../../lib/format'

function remainingParts(target, now) {
  const total = Math.max(0, Math.floor((target - now) / 1000))
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function FlashCard({ product, currency, now }) {
  const price = getSellingPrice(product)
  const compareAt = getComparingPrice(product)
  const saving = compareAt > price ? compareAt - price : 0
  const outOfStock = Number(product.stock) <= 0
  const endsAt = product.flashSaleEndsAt
    ? new Date(product.flashSaleEndsAt).getTime()
    : 0
  const remaining = endsAt ? remainingParts(endsAt, now) : null
  const timeCells = remaining
    ? [
        ['Days', remaining.days],
        ['Hrs', remaining.hours],
        ['Min', remaining.minutes],
        ['Sec', remaining.seconds],
      ]
    : []

  return (
    <article className="bt-flash-card">
      <Link
        to={productPath(product)}
        className="bt-flash-visual"
        aria-label={`View ${product.name}`}
      >
        <ProductVisual product={product} iconSize={44} />
        {saving > 0 ? (
          <span className="bt-flash-save">
            Save {formatPrice(saving, currency)}
          </span>
        ) : null}
        {outOfStock ? <span className="bt-flash-out">Out of stock</span> : null}
      </Link>

      <h3 className="bt-flash-name">
        <Link to={productPath(product)}>{product.name}</Link>
      </h3>

      <div className="bt-flash-price">
        <b>{formatPrice(price, currency)}</b>
        {compareAt > price ? (
          <s>{formatPrice(compareAt, currency)}</s>
        ) : null}
      </div>

      {remaining ? (
        <div
          className="bt-flash-clock"
          role="timer"
          aria-label={`Flash sale ends in ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes and ${remaining.seconds} seconds`}
        >
          {timeCells.map(([label, value]) => (
            <span className="bt-flash-time" key={label}>
              <b>{pad(value)}</b>
              <small>{label}</small>
            </span>
          ))}
        </div>
      ) : null}

      <Link
        to={productPath(product)}
        className="bt-flash-deal"
        tabIndex={outOfStock ? -1 : 0}
        aria-disabled={outOfStock}
      >
        <Icon name="bolt" size={15} />
        {outOfStock ? 'Sold out' : 'View deal'}
      </Link>
    </article>
  )
}

export default function FlashSale({ products, settings }) {
  const trackRef = useRef(null)
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const activeProducts = products.filter((product) => {
    if (!product.flashSaleEndsAt) return true
    const endsAt = new Date(product.flashSaleEndsAt).getTime()
    return Number.isFinite(endsAt) && endsAt > now
  })

  if (!activeProducts.length) return null

  const currency = settings?.currency
  const canScroll = !expanded && activeProducts.length > 2

  function scroll(direction) {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({
      left: direction * Math.max(220, track.clientWidth * 0.85),
      behavior: 'smooth',
    })
  }

  return (
    <section className="bt-flash" aria-labelledby="flash-sale-title">
      <div className="bt-flash-head">
        <div className="bt-flash-heading">
          <p className="bt-eyebrow">Limited time deals</p>
          <h2 id="flash-sale-title" className="bt-section-title">
            Flash Sale
          </h2>
        </div>

        <div className="bt-flash-controls">
          {canScroll ? (
            <>
              <button
                type="button"
                className="bt-icon-button"
                onClick={() => scroll(-1)}
                aria-label="Previous flash deals"
              >
                <Icon name="chevron-left" size={17} />
              </button>
              <button
                type="button"
                className="bt-icon-button"
                onClick={() => scroll(1)}
                aria-label="Next flash deals"
              >
                <Icon name="chevron-right" size={17} />
              </button>
            </>
          ) : null}
          {activeProducts.length > 2 ? (
            <button
              type="button"
              className="bt-flash-viewall"
              onClick={() => setExpanded((current) => !current)}
            >
              {expanded ? 'Show less' : 'View all'}
              <Icon
                name={expanded ? 'chevron-left' : 'chevron-right'}
                size={15}
              />
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={trackRef}
        className={`bt-flash-track${expanded ? ' is-expanded' : ''}`}
      >
        {activeProducts.map((product) => (
          <FlashCard
            key={product.id}
            product={product}
            currency={currency}
            now={now}
          />
        ))}
      </div>
    </section>
  )
}
