const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

export function getPagination(query = {}) {
  const page = positiveInteger(query.page, DEFAULT_PAGE)
  const limit = Math.min(
    positiveInteger(query.limit, DEFAULT_LIMIT),
    MAX_LIMIT,
  )

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  }
}

export function getPaginationMeta({ page, limit, total }) {
  const totalPages = total > 0 ? Math.ceil(total / limit) : 0

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
  }
}
