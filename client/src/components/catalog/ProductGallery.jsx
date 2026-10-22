import { useState } from 'react'
import Icon from '../ui/Icon'

export default function ProductGallery({ images, name, icon, discount }) {
  const gallery = Array.isArray(images) ? images.filter(Boolean) : []
  const [activeIndex, setActiveIndex] = useState(0)
  const hasMultiple = gallery.length > 1
  const safeIndex = gallery.length
    ? Math.min(Math.max(activeIndex, 0), gallery.length - 1)
    : 0
  const activeImage = gallery[safeIndex]

  function show(index) {
    setActiveIndex((index + gallery.length) % gallery.length)
  }

  function handleKeyDown(event) {
    if (!hasMultiple) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      show(safeIndex + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      show(safeIndex - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(gallery.length - 1)
    }
  }

  return (
    <div
      className="bt-pdp-gallery"
      role={hasMultiple ? 'group' : undefined}
      aria-label={hasMultiple ? `${name} image gallery` : undefined}
      tabIndex={hasMultiple ? 0 : undefined}
      onKeyDown={handleKeyDown}
    >
      <div className="bt-pdp-visual">
        {activeImage ? (
          <img
            key={activeImage}
            src={activeImage}
            alt={`${name} - image ${safeIndex + 1} of ${gallery.length}`}
            loading="eager"
          />
        ) : (
          <span className="bt-pdp-fallback">
            <Icon name={icon || 'pc'} size={120} strokeWidth={1} />
          </span>
        )}

        {discount ? (
          <span className="bt-card-discount">-{discount}%</span>
        ) : null}

        {hasMultiple ? (
          <>
            <span className="bt-pdp-counter">
              {safeIndex + 1} / {gallery.length}
            </span>
            <button
              type="button"
              className="bt-pdp-nav is-prev"
              aria-label="Previous image"
              onClick={() => show(safeIndex - 1)}
            >
              <Icon name="chevron-left" size={18} />
            </button>
            <button
              type="button"
              className="bt-pdp-nav is-next"
              aria-label="Next image"
              onClick={() => show(safeIndex + 1)}
            >
              <Icon name="chevron-right" size={18} />
            </button>
          </>
        ) : null}
      </div>

      {hasMultiple ? (
        <div className="bt-pdp-thumbs" aria-label="Product images">
          {gallery.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={index === safeIndex ? 'is-active' : ''}
              aria-label={`Show image ${index + 1} of ${gallery.length}`}
              aria-pressed={index === safeIndex}
              onClick={() => setActiveIndex(index)}
            >
              <img src={image} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
