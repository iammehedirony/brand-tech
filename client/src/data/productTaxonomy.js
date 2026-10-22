import { productCategoryNames } from '../lib/catalog'

export function partOptionsForSubcategories(categories, products) {
  const present = new Set(
    (Array.isArray(products) ? products : []).flatMap(productCategoryNames),
  )
  const names = []
  const seen = new Set()
  const rows = Array.isArray(categories) ? categories : []

  rows.forEach((category) => {
    const name = category?.name
    if (!name || seen.has(name) || !present.has(name)) return
    seen.add(name)
    names.push(name)
  })

  return [
    { label: 'All component types', value: '' },
    ...names.map((name) => ({ label: name, value: name })),
  ]
}
