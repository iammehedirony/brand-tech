import assert from 'node:assert/strict'
import test from 'node:test'
import { NEW_IMAGE_SLOT, orderProductImages } from './productImages.js'

const existingA = { url: 'https://cdn.test/a.webp', altText: 'A' }
const existingB = { url: 'https://cdn.test/b.webp', altText: 'B' }
const uploadedOne = { url: 'https://cdn.test/new-1.webp', publicId: 'new-1' }
const uploadedTwo = { url: 'https://cdn.test/new-2.webp', publicId: 'new-2' }

test('uses the requested order and renumbers sortOrder', () => {
  const result = orderProductImages({
    existingImages: [existingA, existingB],
    uploadedImages: [uploadedOne, uploadedTwo],
    imageOrder: [
      existingA.url,
      NEW_IMAGE_SLOT,
      existingB.url,
      NEW_IMAGE_SLOT,
    ],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [
      existingA.url,
      uploadedOne.url,
      existingB.url,
      uploadedTwo.url,
    ],
  )
  assert.deepEqual(
    result.map((image) => image.sortOrder),
    [0, 1, 2, 3],
  )
  assert.equal(result[1].publicId, 'new-1')
})

test('supports a new image as the main image', () => {
  const result = orderProductImages({
    existingImages: [existingA],
    uploadedImages: [uploadedOne],
    imageOrder: [NEW_IMAGE_SLOT, existingA.url],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [uploadedOne.url, existingA.url],
  )
  assert.deepEqual(
    result.map((image) => image.sortOrder),
    [0, 1],
  )
})

test('falls back to existing images then uploads when no order is sent', () => {
  const result = orderProductImages({
    existingImages: [existingA],
    uploadedImages: [uploadedOne],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [existingA.url, uploadedOne.url],
  )
  assert.deepEqual(
    result.map((image) => image.sortOrder),
    [0, 1],
  )
})

test('falls back when the order length does not match the image count', () => {
  const result = orderProductImages({
    existingImages: [existingA],
    uploadedImages: [uploadedOne],
    imageOrder: [NEW_IMAGE_SLOT],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [existingA.url, uploadedOne.url],
  )
})

test('falls back when the order references an unknown image', () => {
  const result = orderProductImages({
    existingImages: [existingA],
    uploadedImages: [uploadedOne],
    imageOrder: ['https://cdn.test/missing.webp', NEW_IMAGE_SLOT],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [existingA.url, uploadedOne.url],
  )
})

test('falls back when more upload slots are requested than uploads', () => {
  const result = orderProductImages({
    existingImages: [existingA],
    uploadedImages: [uploadedOne],
    imageOrder: [NEW_IMAGE_SLOT, NEW_IMAGE_SLOT],
  })

  assert.deepEqual(
    result.map((image) => image.url),
    [existingA.url, uploadedOne.url],
  )
})
