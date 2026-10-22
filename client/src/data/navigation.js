export function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function categoryPath(value) {
  if (value && typeof value === 'object') {
    return `/c/${value.slug || slugify(value.name)}`
  }
  return `/c/${slugify(value)}`
}

export function isRootCategory(category) {
  return category?.parentId === null || category?.parentId === undefined
}

export function sortCategories(categories) {
  return (categories || []).slice().sort((first, second) => {
    const orderDifference =
      (Number(first.sortOrder) || 0) - (Number(second.sortOrder) || 0)
    if (orderDifference) return orderDifference
    return String(first.name || '').localeCompare(String(second.name || ''))
  })
}

export function categoriesByParent(categories, parentId = null) {
  return sortCategories(categories).filter(
    (category) => (category.parentId ?? null) === parentId,
  )
}

export function categoryTree(categories) {
  const roots = categoriesByParent(categories, null)

  function attach(category) {
    return {
      ...category,
      children: categoriesByParent(categories, category.id).map(attach),
    }
  }

  return roots.map(attach)
}

export function getStoreCategories(db) {
  const categories = Array.isArray(db?.categories)
    ? db.categories
        .map((category, index) => {
          if (typeof category === 'string') {
            return {
              id: index + 1,
              name: category,
            }
          }

          if (!category || typeof category.name !== 'string' || !category.name.trim()) {
            return null
          }

          return {
            ...category,
            name: category.name.trim(),
          }
        })
        .filter(Boolean)
    : []

  return sortCategories(categories)
}

export function findCategory(db, slug) {
  return getStoreCategories(db).find((category) => slugify(category.name) === slug)
}
