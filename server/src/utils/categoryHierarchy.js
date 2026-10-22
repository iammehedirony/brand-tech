import AppError from './AppError.js'

export const MAX_CATEGORY_DEPTH = 3

function normalizeCategoryId(value) {
  if (value === null || value === undefined || value === '') return null
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function buildParentMap(categories) {
  const parents = new Map()
  for (const category of Array.isArray(categories) ? categories : []) {
    const id = normalizeCategoryId(category?.id)
    if (id === null) continue
    parents.set(id, normalizeCategoryId(category?.parentId))
  }
  return parents
}

function buildChildrenMap(categories) {
  const children = new Map()
  for (const category of Array.isArray(categories) ? categories : []) {
    const id = normalizeCategoryId(category?.id)
    const parentId = normalizeCategoryId(category?.parentId)
    if (id === null || parentId === null) continue
    const list = children.get(parentId) || []
    list.push(id)
    children.set(parentId, list)
  }
  return children
}

export function categoryDepth(categories, categoryId) {
  const parents = buildParentMap(categories)
  const startId = normalizeCategoryId(categoryId)
  if (startId === null || !parents.has(startId)) return 0

  const memo = new Map()
  const visiting = new Set()

  function visit(id) {
    if (id === null) return 0
    if (!parents.has(id)) return 0
    if (memo.has(id)) return memo.get(id)
    if (visiting.has(id)) return Infinity

    visiting.add(id)
    const parentDepth = visit(parents.get(id))
    visiting.delete(id)

    const depth = parentDepth === Infinity ? Infinity : parentDepth + 1
    memo.set(id, depth)
    return depth
  }

  return visit(startId)
}

export function categorySubtreeHeight(categories, categoryId) {
  const children = buildChildrenMap(categories)
  const startId = normalizeCategoryId(categoryId)
  if (startId === null || !children.has(startId)) return 0

  function visit(id, visiting) {
    if (visiting.has(id)) return Infinity
    const nextVisiting = new Set(visiting).add(id)
    const childIds = children.get(id) || []
    if (!childIds.length) return 0

    let height = 0
    for (const childId of childIds) {
      const childHeight = visit(childId, nextVisiting)
      if (childHeight === Infinity) return Infinity
      height = Math.max(height, childHeight + 1)
    }
    return height
  }

  return visit(startId, new Set())
}

export function assertValidCategoryParent(
  categories,
  categoryId,
  parentId,
  maxDepth = MAX_CATEGORY_DEPTH,
) {
  const normalizedParentId = normalizeCategoryId(parentId)
  if (normalizedParentId === null) return null

  const normalizedCategoryId = normalizeCategoryId(categoryId)
  if (
    normalizedCategoryId !== null &&
    normalizedParentId === normalizedCategoryId
  ) {
    throw new AppError('A category cannot be its own parent.', 400)
  }

  const parents = buildParentMap(categories)
  if (!parents.has(normalizedParentId)) {
    throw new AppError('Parent category not found.', 400)
  }

  let current = normalizedParentId
  const seen = new Set()
  while (current !== null) {
    if (current === normalizedCategoryId) {
      throw new AppError(
        'A category cannot be nested inside one of its own subcategories.',
        400,
      )
    }
    if (seen.has(current)) {
      throw new AppError('The category hierarchy contains a cycle.', 400)
    }
    seen.add(current)
    current = parents.has(current) ? parents.get(current) : null
  }

  const parentDepth = categoryDepth(categories, normalizedParentId)
  if (parentDepth === Infinity) {
    throw new AppError('The category hierarchy contains a cycle.', 400)
  }
  if (parentDepth + 1 > maxDepth) {
    throw new AppError(
      `Categories can be nested at most ${maxDepth} levels deep.`,
      400,
    )
  }

  if (normalizedCategoryId !== null) {
    const subtreeHeight = categorySubtreeHeight(categories, normalizedCategoryId)
    if (subtreeHeight === Infinity) {
      throw new AppError('The category hierarchy contains a cycle.', 400)
    }
    if (parentDepth + 1 + subtreeHeight > maxDepth) {
      throw new AppError(
        `Moving this category would exceed the maximum category depth of ${maxDepth}.`,
        400,
      )
    }
  }

  return normalizedParentId
}
