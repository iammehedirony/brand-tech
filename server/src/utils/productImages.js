export const NEW_IMAGE_SLOT = '__new__'

function withSortOrder(images) {
  return images.map((image, index) => ({ ...image, sortOrder: index }))
}

export function orderProductImages({
  existingImages = [],
  uploadedImages = [],
  imageOrder,
} = {}) {
  const existing = Array.isArray(existingImages) ? existingImages : []
  const uploaded = Array.isArray(uploadedImages) ? uploadedImages : []
  const fallback = () => withSortOrder([...existing, ...uploaded])

  if (
    !Array.isArray(imageOrder) ||
    imageOrder.length !== existing.length + uploaded.length
  ) {
    return fallback()
  }

  const existingByUrl = new Map()
  for (const image of existing) {
    if (image?.url && !existingByUrl.has(image.url)) {
      existingByUrl.set(image.url, image)
    }
  }

  const uploadQueue = uploaded.slice()
  const ordered = []

  for (const slot of imageOrder) {
    if (slot === NEW_IMAGE_SLOT) {
      const nextUpload = uploadQueue.shift()
      if (!nextUpload) return fallback()
      ordered.push(nextUpload)
      continue
    }

    const existingImage = existingByUrl.get(slot)
    if (!existingImage) return fallback()
    existingByUrl.delete(slot)
    ordered.push(existingImage)
  }

  if (uploadQueue.length || existingByUrl.size) return fallback()

  return withSortOrder(ordered)
}
