import assert from 'node:assert/strict'
import test from 'node:test'
import {
  categorySubtreeProductCounts,
  descendantCategoryIds,
  visibleCategoryIds,
} from './categoryVisibility.js'

const categories = [
  { id: 1, parentId: null, active: true },
  { id: 2, parentId: 1, active: true },
  { id: 3, parentId: 2, active: true },
  { id: 4, parentId: 1, active: false },
  { id: 5, parentId: 4, active: true },
  { id: 6, parentId: null, active: false },
  { id: 7, parentId: 8, active: true },
  { id: 8, parentId: 7, active: true },
]

test('visibleCategoryIds requires the full ancestor chain to be active', () => {
  assert.deepEqual([...visibleCategoryIds(categories)].sort(), [1, 2, 3])
})

test('descendantCategoryIds includes the whole subtree', () => {
  assert.deepEqual(descendantCategoryIds(categories, 1).sort(), [1, 2, 3, 4, 5])
})

test('visible-only descendants exclude inactive branches', () => {
  assert.deepEqual(descendantCategoryIds(categories, 1, { visibleOnly: true }).sort(), [1, 2, 3])
})

test('category cycles are not treated as visible', () => {
  assert.equal(visibleCategoryIds(categories).has(7), false)
  assert.equal(visibleCategoryIds(categories).has(8), false)
})

const countCategories = [
  { id: 1, parentId: null, active: true },
  { id: 2, parentId: 1, active: true },
  { id: 3, parentId: 1, active: true },
  { id: 4, parentId: 2, active: true },
  { id: 5, parentId: null, active: false },
  { id: 6, parentId: 5, active: true },
]

test('a product in two child categories counts once on the parent', () => {
  const counts = categorySubtreeProductCounts(countCategories, [
    { active: true, categoryIds: [2, 3] },
  ])

  assert.equal(counts.get(1), 1)
  assert.equal(counts.get(2), 1)
  assert.equal(counts.get(3), 1)
})

test('subtree product counts include deep descendants once and skip inactive branches', () => {
  const counts = categorySubtreeProductCounts(countCategories, [
    { active: true, categoryIds: [2, 3] },
    { active: true, categoryIds: [4] },
    { active: true, categoryIds: [2, 4] },
    { active: true, categoryIds: [6] },
    { active: false, categoryIds: [2] },
  ])

  assert.equal(counts.get(1), 3)
  assert.equal(counts.get(2), 3)
  assert.equal(counts.get(3), 1)
  assert.equal(counts.get(4), 2)
  assert.equal(counts.has(5), false)
  assert.equal(counts.has(6), false)
})

test('a product linked to a parent and descendants is not double counted', () => {
  const counts = categorySubtreeProductCounts(countCategories, [
    { active: true, categoryIds: [1, 2, 3] },
    { active: true, categoryIds: [2, 4] },
  ])

  assert.equal(counts.get(1), 2)
  assert.equal(counts.get(2), 2)
  assert.equal(counts.get(3), 1)
  assert.equal(counts.get(4), 1)
})

test('child category counts include their subtree and count products once', () => {
  const counts = categorySubtreeProductCounts(countCategories, [
    { active: true, categoryIds: [2, 4] },
    { active: true, categoryIds: [4] },
    { active: true, categoryIds: [3] },
    { active: true, categoryIds: [6] },
    { active: false, categoryIds: [4] },
  ])

  assert.equal(counts.get(2), 2)
  assert.equal(counts.get(3), 1)
  assert.equal(counts.get(4), 2)
  assert.equal(counts.get(1), 3)
  assert.equal(counts.has(6), false)
})
