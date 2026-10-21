import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { destroyAsset, uploadBuffer } from '../utils/cloudinaryUpload.js'
import { sendSuccess } from '../utils/response.js'

function requireFile(file) {
  if (!file) throw new AppError('An image file is required.', 400)
  return file
}

function imageResult(result) {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
  }
}

export const uploadProductImages = catchAsync(async (request, response) => {
  const files = request.files || []
  if (!files.length) {
    throw new AppError('At least one image file is required.', 400)
  }

  const product = await prisma.product.findUnique({
    where: { id: request.params.id },
    select: { id: true },
  })
  if (!product) throw new AppError('Product not found.', 404)

  const uploaded = []
  try {
    for (const file of files) {
      const result = await uploadBuffer(file.buffer, {
        folder: `brandtech/products/${product.id}`,
      })
      const image = await prisma.productImage.create({
        data: {
          productId: product.id,
          url: result.secure_url,
          publicId: result.public_id,
          altText: request.body.altText || null,
          sortOrder: Number(request.body.sortOrder || 0) + uploaded.length,
        },
      })
      uploaded.push({ ...image, ...imageResult(result) })
    }
  } catch (error) {
    await Promise.allSettled(
      uploaded.map((image) => destroyAsset(image.publicId)),
    )
    throw error
  }

  return sendSuccess(response, { images: uploaded }, 201)
})

export const uploadCategoryImage = catchAsync(async (request, response) => {
  const file = requireFile(request.file)
  const category = await prisma.category.findUnique({
    where: { id: request.params.id },
  })
  if (!category) throw new AppError('Category not found.', 404)

  const result = await uploadBuffer(file.buffer, {
    folder: `brandtech/categories/${category.id}`,
  })
  const updated = await prisma.category.update({
    where: { id: category.id },
    data: {
      imageUrl: result.secure_url,
      imagePublicId: result.public_id,
    },
  })
  return sendSuccess(response, { category: updated, image: imageResult(result) })
})

export const uploadBrandImage = catchAsync(async (request, response) => {
  const file = requireFile(request.file)
  const brand = await prisma.brand.findUnique({
    where: { id: request.params.id },
  })
  if (!brand) throw new AppError('Brand not found.', 404)

  const result = await uploadBuffer(file.buffer, {
    folder: `brandtech/brands/${brand.id}`,
  })
  const updated = await prisma.brand.update({
    where: { id: brand.id },
    data: {
      imageUrl: result.secure_url,
      imagePublicId: result.public_id,
    },
  })
  return sendSuccess(response, { brand: updated, image: imageResult(result) })
})
