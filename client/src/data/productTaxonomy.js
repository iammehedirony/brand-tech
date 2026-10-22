export const PRODUCT_PARTS = [
  { value: 'CPU', label: 'CPU' },
  { value: 'COOLER', label: 'CPU Cooler' },
  { value: 'MOTHERBOARD', label: 'Motherboard' },
  { value: 'MEMORY', label: 'RAM' },
  { value: 'STORAGE', label: 'Storage / SSD' },
  { value: 'GPU', label: 'Graphics Card' },
  { value: 'PSU', label: 'Power Supply' },
  { value: 'CASE', label: 'Casing' },
  { value: 'MONITOR', label: 'Monitor' },
  { value: 'KEYBOARD', label: 'Keyboard' },
  { value: 'MOUSE', label: 'Mouse' },
  { value: 'HEADSET', label: 'Headset' },
  { value: 'PERIPHERAL', label: 'Other Peripheral' },
  { value: 'OTHER', label: 'Other' },
]

const PART_LABELS = new Map(PRODUCT_PARTS.map((part) => [part.value, part.label]))

export function productPartLabel(value) {
  return PART_LABELS.get(value) || value || 'Other'
}

export function partOptionsForProducts(products) {
  const present = new Set(
    (Array.isArray(products) ? products : [])
      .map((product) => product?.part)
      .filter(Boolean),
  )

  return [
    { label: 'All component types', value: '' },
    ...PRODUCT_PARTS.filter((part) => present.has(part.value)),
  ]
}
