import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MAX_CATEGORY_DEPTH,
  assertValidCategoryParent,
  categoryDepth,
  categorySubtreeHeight,
} from './categoryHierarchy.js'

const categories = [
  { id: 1, parentId: null },
  { id: 2, parentId: 1 },
  { id: 3, parentId: 2 },
  { id: 4, parentId: 3 },
]

test('categoryDepth uses roots as level 1', () => {
  assert.equal(categoryDepth(categories, 1), 1)
  assert.equal(categoryDepth(categories, 2), 2)
  assert.equal(categoryDepth(categories, 3), 3)
  assert.equal(categoryDepth(categories, 4), 4)
})

test('categorySubtreeHeight counts descendant levels', () => {
  assert.equal(categorySubtreeHeight(categories, 1), 3)
  assert.equal(categorySubtreeHeight(categories, 2), 2)
  assert.equal(categorySubtreeHeight(categories, 4), 0)
})

test('allows a new child while the resulting depth is within the limit', () => {
  const parentId = assertValidCategoryParent(categories, null, 2)
  assert.equal(parentId, 2)
})

test('rejects a new child that would exceed the maximum depth', () => {
  assert.throws(
    () => assertValidCategoryParent(categories, null, 3),
    (error) =>
      error.statusCode === 400 &&
      error.message.includes(String(MAX_CATEGORY_DEPTH)),
  )
})

test('rejects making a category its own parent', () => {
  assert.throws(
    () => assertValidCategoryParent(categories, 2, 2),
    (error) => error.statusCode === 400 && error.message.includes('own parent'),
  )
})

test('rejects moving a category under one of its descendants', () => {
  assert.throws(
    () => assertValidCategoryParent(categories, 1, 3),
    (error) =>
      error.statusCode === 400 &&
      error.message.includes('own subcategories'),
  )
})

test('rejects moving a subtree if it would exceed the maximum depth', () => {
  const otherRoot = [...categories, { id: 10, parentId: null }]
  assert.throws(
    () => assertValidCategoryParent(otherRoot, 2, 10),
    (error) =>
      error.statusCode === 400 &&
      error.message.includes('maximum category depth'),
  )
})

test('allows moving a subtree when the new depth fits', () => {
  const otherRoot = [...categories, { id: 10, parentId: null }]
  assert.equal(assertValidCategoryParent(otherRoot, 4, 10), 10)
})

test('rejects a missing parent', () => {
  assert.throws(
    () => assertValidCategoryParent(categories, null, 999),
    (error) =>
      error.statusCode === 400 && error.message.includes('Parent category'),
  )
})

test('rejects an existing cycle in the hierarchy', () => {
  const cyclic = [
    { id: 1, parentId: 3 },
    { id: 2, parentId: 1 },
    { id: 3, parentId: 2 },
    { id: 10, parentId: null },
  ]
  assert.throws(
    () => assertValidCategoryParent(cyclic, 10, 1),
    (error) =>
      error.statusCode === 400 && error.message.includes('cycle'),
  )
})
