import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assertBrandMatchesCategories,
  normalizeCategoryIds,
  resolveCategorySelection,
  syncProductCategories,
} from './productCategories.js'

function createTransaction(initialLinks, { brandCategories = [] } = {}) {
  const links = new Map(
    initialLinks.map((link) => [
      link.categoryId,
      { productId: 1, ...link },
    ]),
  )
  const operations = []

  function primaryCount() {
    return [...links.values()].filter((link) => link.isPrimary).length
  }

  function guardUniquePrimary() {
    if (primaryCount() > 1) {
      throw new Error('duplicate primary category')
    }
  }

  return {
    operations,
    productCategory: {
      async findMany() {
        return [...links.values()].map((link) => ({ ...link }))
      },
      async updateMany({ where, data }) {
        for (const [categoryId, link] of links) {
          if (link.productId === where.productId && link.isPrimary) {
            link.isPrimary = data.isPrimary
            operations.push(`clear-primary:${categoryId}`)
          }
        }
        guardUniquePrimary()
      },
      async createMany({ data }) {
        for (const row of data) {
          links.set(row.categoryId, { ...row })
          operations.push(`create:${row.categoryId}:${row.isPrimary}`)
        }
        guardUniquePrimary()
      },
      async deleteMany({ where }) {
        for (const categoryId of where.categoryId.in) {
          if (links.delete(categoryId)) operations.push(`delete:${categoryId}`)
        }
        guardUniquePrimary()
      },
      async update({ where, data }) {
        const categoryId = where.productId_categoryId.categoryId
        const link = links.get(categoryId)
        if (!link) throw new Error('category link missing')
        if (
          data.isPrimary &&
          [...links.values()].some(
            (item) => item.categoryId !== categoryId && item.isPrimary,
          )
        ) {
          throw new Error('duplicate primary category')
        }
        link.isPrimary = data.isPrimary
        operations.push(`set-primary:${categoryId}`)
        guardUniquePrimary()
      },
    },
    brand: {
      async findUnique({ where, select }) {
        const allowed = select?.categories?.where?.id?.in
        return {
          id: 1,
          categories: brandCategories
            .filter((id) => !allowed || allowed.includes(id))
            .map((id) => ({ id })),
        }
      },
    },
  }
}

test('normalizeCategoryIds removes duplicates and invalid values', () => {
  assert.deepEqual(normalizeCategoryIds(['2', 2, 0, -1, 3, 'x']), [2, 3])
})

test('resolveCategorySelection requires a selected primary', () => {
  assert.deepEqual(resolveCategorySelection([2, 3], 3), {
    categoryIds: [2, 3],
    primaryCategoryId: 3,
  })
  assert.throws(
    () => resolveCategorySelection([2, 3], 4),
    /Primary category must be one of the selected categories/,
  )
})

test('primary swap clears the old primary before setting the new one', async () => {
  const transaction = createTransaction([
    { categoryId: 1, isPrimary: true },
    { categoryId: 2, isPrimary: false },
  ])

  await syncProductCategories(transaction, 1, [1, 2], 2)

  assert.deepEqual(transaction.operations, [
    'clear-primary:1',
    'set-primary:2',
  ])
})

test('primary swap inserts a missing primary after clearing the old one', async () => {
  const transaction = createTransaction([
    { categoryId: 1, isPrimary: true },
  ])

  await syncProductCategories(transaction, 1, [1, 2], 2)

  assert.deepEqual(transaction.operations, [
    'clear-primary:1',
    'create:2:false',
    'set-primary:2',
  ])
})

test('removing the old primary and adding a new one stays unique', async () => {
  const transaction = createTransaction([
    { categoryId: 1, isPrimary: true },
  ])

  await syncProductCategories(transaction, 1, [2, 3], 3)

  assert.deepEqual(transaction.operations, [
    'clear-primary:1',
    'create:2:false',
    'create:3:false',
    'delete:1',
    'set-primary:3',
  ])
})

test('keeping the same primary does not clear it', async () => {
  const transaction = createTransaction([
    { categoryId: 1, isPrimary: true },
    { categoryId: 2, isPrimary: false },
  ])

  await syncProductCategories(transaction, 1, [1, 2, 3], 1)

  assert.deepEqual(transaction.operations, [
    'create:3:false',
    'set-primary:1',
  ])
})

test('sync rejects a primary outside the selected categories', async () => {
  const transaction = createTransaction([
    { categoryId: 1, isPrimary: true },
  ])

  await assert.rejects(
    () => syncProductCategories(transaction, 1, [1, 2], 3),
    /Primary category must be one of the selected categories/,
  )
  assert.deepEqual(transaction.operations, [])
})

test('brand validation requires a category shared with the brand', async () => {
  const matching = createTransaction([], { brandCategories: [2] })
  await assert.doesNotReject(() =>
    assertBrandMatchesCategories(matching, 1, [2, 3]),
  )

  const mismatching = createTransaction([], { brandCategories: [9] })
  await assert.rejects(
    () => assertBrandMatchesCategories(mismatching, 1, [2, 3]),
    /not available in the selected categories/,
  )
})
