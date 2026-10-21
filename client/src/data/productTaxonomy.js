import { slugify } from './navigation'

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

export const CATEGORY_SUBCATEGORIES = {
  components: [
    { label: 'All Components', value: '' },
    { label: 'CPU', value: 'CPU' },
    { label: 'CPU Cooler', value: 'COOLER' },
    { label: 'Motherboard', value: 'MOTHERBOARD' },
    { label: 'RAM', value: 'MEMORY' },
    { label: 'Storage / SSD', value: 'STORAGE' },
    { label: 'Power Supply', value: 'PSU' },
    { label: 'Casing', value: 'CASE' },
  ],
  peripheral: [
    { label: 'All Peripherals', value: '' },
    { label: 'Keyboard', value: 'KEYBOARD' },
    { label: 'Mouse', value: 'MOUSE' },
    { label: 'Headset', value: 'HEADSET' },
    { label: 'Other Peripheral', value: 'PERIPHERAL' },
  ],
  gaming: [
    { label: 'All Gaming', value: '' },
    { label: 'Graphics Card', value: 'GPU' },
    { label: 'Gaming Keyboard', value: 'KEYBOARD' },
    { label: 'Gaming Mouse', value: 'MOUSE' },
    { label: 'Gaming Headset', value: 'HEADSET' },
    { label: 'Gaming Monitor', value: 'MONITOR' },
  ],
}

export function productPartLabel(value) {
  return PART_LABELS.get(value) || value || 'Other'
}

export function subcategoriesForCategory(category) {
  const slug =
    typeof category === 'string'
      ? slugify(category)
      : slugify(category?.slug || category?.name || '')
  return CATEGORY_SUBCATEGORIES[slug] || []
}
