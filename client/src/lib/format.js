export function formatNumber(value) {
  const number = Number(value)
  return Number.isFinite(number)
    ? number.toLocaleString('en-IN', { maximumFractionDigits: 0 })
    : '0'
}

export function formatPrice(value, currency = '৳') {
  return `${currency || '৳'} ${formatNumber(value)}`
}

export function formatRating(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(1) : '0.0'
}
