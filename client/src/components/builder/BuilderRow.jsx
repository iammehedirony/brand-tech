import Icon from '../ui/Icon'
import { formatTaka } from '../../lib/builder'

export default function BuilderRow({
  slot,
  product,
  quantity,
  price,
  currency,
  onChoose,
  onRemove,
  onQuantity,
}) {
  return (
    <div className={`bt-builder-row ${product ? 'is-done' : ''}`}>
      <div className="bt-builder-row-icon">
        <Icon name={slot.icon} size={22} strokeWidth={1.5} />
      </div>

      <div className="bt-builder-row-name">
        <b>{slot.name}</b>
        <span>
          {product
            ? 'Selected'
            : slot.max > 1
              ? `Required (up to ${slot.max})`
              : 'Required'}
        </span>
      </div>

      <div className="bt-builder-row-selection">
        {product ? (
          <>
            <span className="bt-builder-selected-name">{product.name}</span>
            <br />
            <span className="bt-builder-selected-price">
              {formatTaka(price * quantity, currency)}
            </span>
            {quantity > 1 ? (
              <small>
                {' '}
                {quantity} x {formatTaka(price, currency)}
              </small>
            ) : null}
          </>
        ) : (
          <em>No product chosen</em>
        )}
      </div>

      <div className="bt-builder-row-actions">
        {product && slot.max > 1 ? (
          <div className="bt-builder-quantity">
            <button
              type="button"
              onClick={() => onQuantity(-1)}
              aria-label={`Fewer ${slot.name}`}
            >
              -
            </button>
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => onQuantity(1)}
              aria-label={`More ${slot.name}`}
            >
              +
            </button>
          </div>
        ) : null}

        <button
          type="button"
          className="bt-builder-btn"
          onClick={onChoose}
        >
          {product ? 'Change' : 'Choose'}
        </button>

        {product ? (
          <button
            type="button"
            className="bt-builder-remove"
            onClick={onRemove}
            aria-label={`Remove ${slot.name}`}
          >
            ×
          </button>
        ) : null}
      </div>
    </div>
  )
}
