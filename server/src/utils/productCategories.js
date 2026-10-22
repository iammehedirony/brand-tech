import AppError from './AppError.js'

export function normalizeCategoryIds(values) {
  const ids = []
  for (const value of Array.isArray(values) ? values : []) {
    const id = Number(value)
    if (Number.isInteger(id) && id > 0 && !ids.includes(id)) ids.push(id)
  }
  return ids
}

export function resolveCategorySelection(
  categoryIds,
  primaryCategoryId,
  currentPrimaryCategoryId = null,
) {
  const ids = normalizeCategoryIds(categoryIds)
  if (!ids.length) {
    throw new AppError('At least one category is required.', 400)
  }

  let primary =
    primaryCategoryId === undefined ||
    primaryCategoryId === null ||
    primaryCategoryId === ''
      ? null
      : Number(primaryCategoryId)

  if (primary !== null && !ids.includes(primary)) {
    throw new AppError(
      'Primary category must be one of the selected categories.',
      400,
    )
  }

  if (primary === null) {
    const current = Number(currentPrimaryCategoryId)
    primary = ids.includes(current) ? current : ids[0]
  }

  return { categoryIds: ids, primaryCategoryId: primary }
}

export async function assertCategoriesExist(client, categoryIds) {
  const ids = normalizeCategoryIds(categoryIds)
  if (!ids.length) {
    throw new AppError('At least one category is required.', 400)
  }
  const categories = await client.category.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  })
  if (categories.length !== ids.length) {
    throw new AppError('One or more categories were not found.', 400)
  }
}

export async function assertBrandMatchesCategories(client, brandId, categoryIds) {
  if (brandId === undefined || brandId === null || brandId === '') return

  const brand = await client.brand.findUnique({
    where: { id: Number(brandId) },
    select: {
      id: true,
      categories: {
        where: { id: { in: normalizeCategoryIds(categoryIds) } },
        select: { id: true },
        take: 1,
      },
    },
  })
  if (!brand) throw new AppError('Brand not found.', 400)
  if (!brand.categories.length) {
    throw new AppError(
      'The selected brand is not available in the selected categories.',
      400,
    )
  }
}

export async function syncProductCategories(
  transaction,
  productId,
  categoryIds,
  primaryCategoryId,
) {
  const ids = normalizeCategoryIds(categoryIds)
  const primary = Number(primaryCategoryId)
  if (!ids.length) {
    throw new AppError('At least one category is required.', 400)
  }
  if (!ids.includes(primary)) {
    throw new AppError(
      'Primary category must be one of the selected categories.',
      400,
    )
  }

  const current = await transaction.productCategory.findMany({
    where: { productId },
    select: { categoryId: true, isPrimary: true },
  })
  const currentPrimary = current.find((link) => link.isPrimary)

  if (currentPrimary && currentPrimary.categoryId !== primary) {
    await transaction.productCategory.updateMany({
      where: { productId, isPrimary: true },
      data: { isPrimary: false },
    })
  }

  const existingIds = new Set(current.map((link) => link.categoryId))
  const missingIds = ids.filter((categoryId) => !existingIds.has(categoryId))
  if (missingIds.length) {
    await transaction.productCategory.createMany({
      data: missingIds.map((categoryId) => ({
        productId,
        categoryId,
        isPrimary: false,
      })),
      skipDuplicates: true,
    })
  }

  const nextIds = new Set(ids)
  const removedIds = current
    .map((link) => link.categoryId)
    .filter((categoryId) => !nextIds.has(categoryId))
  if (removedIds.length) {
    await transaction.productCategory.deleteMany({
      where: { productId, categoryId: { in: removedIds } },
    })
  }

  await transaction.productCategory.update({
    where: {
      productId_categoryId: { productId, categoryId: primary },
    },
    data: { isPrimary: true },
  })
}
