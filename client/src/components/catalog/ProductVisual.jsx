import Icon from '../ui/Icon'

export default function ProductVisual({
  product,
  className = '',
  iconSize = 56,
}) {
  const image = Array.isArray(product?.images) ? product.images[0] : ''

  return (
    <div className={`bt-product-visual ${className}`}>
      {image ? (
        <img src={image} alt={product.name} loading="lazy" />
      ) : (
        <Icon
          name={product?.icon || 'pc'}
          size={iconSize}
          strokeWidth={1.2}
        />
      )}
    </div>
  )
}
