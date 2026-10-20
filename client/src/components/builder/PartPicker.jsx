import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getSellingPrice } from '../../lib/catalog'
import {
  checkCandidate,
  formatTaka,
} from '../../lib/builder'
import Icon from '../ui/Icon'

export default function PartPicker({
  slot,
  slotIndex,
  selected,
  quantities,
  slots,
  products,
  settings,
  onSelect,
  onClose,
}) {
  const [onlyCompatible, setOnlyCompatible] = useState(false)
  const closeRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const options = products
    .filter((product) => product.part === slot.name)
    .map((product) => ({
      product,
      bad: checkCandidate(
        selected,
        quantities,
        slots,
        products,
        slotIndex,
        product.id,
      ),
    }))
  const hidden = onlyCompatible
    ? options.filter((option) => option.bad).length
    : 0
  const visible = onlyCompatible
    ? options.filter((option) => !option.bad)
    : options

  return createPortal(
    <div
      className="bt-builder-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="bt-builder-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="builder-picker-title"
      >
        <div className="bt-builder-picker-head">
          <b id="builder-picker-title">Choose {slot.name}</b>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close picker"
          >
            ×
          </button>
        </div>

        <div className="bt-builder-picker-body">
          <label className="bt-builder-check bt-builder-compatible-toggle">
            <input
              type="checkbox"
              checked={onlyCompatible}
              onChange={(event) => setOnlyCompatible(event.target.checked)}
            />
            Show only compatible parts
            {hidden ? <small>({hidden} hidden)</small> : null}
          </label>

          {visible.map(({ product, bad }) => (
            <div className="bt-builder-option" key={product.id}>
              <div>
                <b>{product.name}</b>
                <small>
                  {Number(product.stock) > 0 ? 'In stock' : 'Out of stock'}
                  {bad ? (
                    <span className="bt-builder-option-warning"> {bad}</span>
                  ) : null}
                </small>
              </div>
              <div className="bt-builder-option-price">
                {formatTaka(
                  getSellingPrice(product, settings),
                  settings?.currency || '৳',
                )}
              </div>
              <button
                type="button"
                className="bt-builder-btn"
                disabled={Number(product.stock) <= 0}
                onClick={() => onSelect(product.id)}
              >
                Select
              </button>
            </div>
          ))}

          {!visible.length ? (
            <div className="bt-builder-picker-empty">
              <Icon name="cpu" size={36} />
              <b>No compatible parts</b>
              <span>
                Nothing in this step fits your other parts. Change your
                selection or turn the filter off.
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
