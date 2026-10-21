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
              icon: 'grid',
            }
          }

          if (!category || typeof category.name !== 'string' || !category.name.trim()) {
            return null
          }

          return {
            ...category,
            name: category.name.trim(),
            icon: category.icon || 'grid',
          }
        })
        .filter(Boolean)
    : []

  return categories
}

export function findCategory(db, slug) {
  return getStoreCategories(db).find((category) => slugify(category.name) === slug)
}
