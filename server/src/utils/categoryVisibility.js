function normalizeId(value) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function buildById(categories) {
  const byId = new Map()
  for (const category of Array.isArray(categories) ? categories : []) {
    const id = normalizeId(category?.id)
    if (id) byId.set(id, category)
  }
  return byId
}

export function visibleCategoryIds(categories) {
  const byId = buildById(categories)
  const memo = new Map()

  function isVisible(id, path) {
    if (memo.has(id)) return memo.get(id)
    const category = byId.get(id)
    if (!category || !category.active || path.has(id)) {
      memo.set(id, false)
      return false
    }

    const parentId = normalizeId(category.parentId)
    if (!parentId) {
      memo.set(id, true)
      return true
    }

    path.add(id)
    const visible = isVisible(parentId, path)
    path.delete(id)
    memo.set(id, visible)
    return visible
  }

  const result = new Set()
  for (const id of byId.keys()) {
    if (isVisible(id, new Set())) result.add(id)
  }
  return result
}

export function categorySubtreeProductCounts(categories, products) {
  const byId = buildById(categories)
  const visible = visibleCategoryIds(categories)
  const counts = new Map()

  for (const product of Array.isArray(products) ? products : []) {
    if (product?.active === false) continue

    const affected = new Set()
    for (const linkedId of product?.categoryIds || []) {
      const categoryId = normalizeId(linkedId)
      if (!categoryId || !visible.has(categoryId)) continue

      let current = categoryId
      const path = new Set()
      while (current && visible.has(current) && !path.has(current)) {
        path.add(current)
        affected.add(current)
        current = normalizeId(byId.get(current)?.parentId)
      }
    }

    for (const categoryId of affected) {
      counts.set(categoryId, (counts.get(categoryId) || 0) + 1)
    }
  }

  return counts
}

export function descendantCategoryIds(categories, rootId, { visibleOnly = false } = {}) {
  const id = normalizeId(rootId)
  if (!id) return []

  const childrenByParent = new Map()
  for (const category of Array.isArray(categories) ? categories : []) {
    const categoryId = normalizeId(category?.id)
    const parentId = normalizeId(category?.parentId)
    if (!categoryId || !parentId) continue
    if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, [])
    childrenByParent.get(parentId).push(categoryId)
  }

  const visible = visibleOnly ? visibleCategoryIds(categories) : null
  const result = new Set()
  const queue = [id]
  while (queue.length) {
    const current = queue.shift()
    if (result.has(current)) continue
    result.add(current)
    for (const childId of childrenByParent.get(current) || []) {
      if (!result.has(childId)) queue.push(childId)
    }
  }

  return [...result].filter((categoryId) => !visible || visible.has(categoryId))
}
