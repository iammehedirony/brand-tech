export const FALLBACK_CATEGORIES = [
  { id: 1, name: 'Desktop PC', icon: 'desktop' },
  { id: 2, name: 'Laptop', icon: 'laptop' },
  { id: 3, name: 'Components', icon: 'cpu' },
  { id: 4, name: 'Monitor', icon: 'monitor' },
  { id: 5, name: 'Peripheral', icon: 'keyboard' },
  { id: 6, name: 'Gaming', icon: 'gpu' },
  { id: 7, name: 'Networking', icon: 'network' },
  { id: 8, name: 'Accessories', icon: 'headphones' },
]

const FALLBACK_ICONS = {
  'Desktop PC': 'desktop',
  Laptop: 'laptop',
  Components: 'cpu',
  Monitor: 'monitor',
  Peripheral: 'keyboard',
  Gaming: 'gpu',
  Networking: 'network',
  Accessories: 'headphones',
}

export function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function categoryPath(name) {
  return `/c/${slugify(name)}`
}

export function getStoreCategories(db) {
  const categories = Array.isArray(db?.categories)
    ? db.categories
        .map((category, index) => {
          if (typeof category === 'string') {
            return {
              id: index + 1,
              name: category,
              icon: FALLBACK_ICONS[category] || 'grid',
            }
          }

          if (!category || typeof category.name !== 'string' || !category.name.trim()) {
            return null
          }

          return {
            ...category,
            name: category.name.trim(),
            icon: category.icon || FALLBACK_ICONS[category.name] || 'grid',
          }
        })
        .filter(Boolean)
    : []

  return categories.length ? categories : FALLBACK_CATEGORIES
}

export function findCategory(db, slug) {
  return getStoreCategories(db).find((category) => slugify(category.name) === slug)
}
