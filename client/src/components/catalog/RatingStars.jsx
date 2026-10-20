import Icon from '../ui/Icon'
import { formatRating } from '../../lib/format'

export default function RatingStars({
  rating = 0,
  count,
  size = 13,
  showValue = false,
  className = '',
}) {
  const rounded = Math.round(Number(rating) || 0)

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="inline-flex items-center gap-0.5 text-primary" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Icon
            key={index}
            name="star"
            size={size}
            strokeWidth={1.2}
            fill={index < rounded ? 'currentColor' : 'none'}
            className={index < rounded ? '' : 'opacity-40'}
          />
        ))}
      </span>
      {showValue ? (
        <b className="text-xs font-semibold">{formatRating(rating)}</b>
      ) : null}
      {count ? <small className="text-[11px] text-muted">({count})</small> : null}
    </span>
  )
}
