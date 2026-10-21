import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import { destroyAssets } from '../utils/cloudinaryUpload.js'

const productInclude = {
  category: true,
  brand: true,
  images: { orderBy: { sortOrder: 'asc' } },
  tags: { include: { tag: true } },
}

function productData(body) {
  const {
    images = [],
    tagIds = [],
    categoryId,
    brandId,
    ...data
  } = body
  return {
    ...data,
    categoryId: categoryId ?? null,
    brandId: brandId ?? null,
    images: {
      create: images,
    },
    tags: {
      create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })),
    },
  }
}

export const createProduct = catchAsync(async (request, response) => {
  const product = await prisma.product.create({
    data: productData(request.body),
    include: productInclude,
  })
  return sendSuccess(response, { product }, 201)
})

export const updateProduct = catchAsync(async (request, response) => {
  const {
    images,
    tagIds,
    categoryId,
    brandId,
    ...data
  } = request.body
  const oldPublicIds = []
  const product = await prisma.$transaction(async (transaction) => {
    await transaction.product.findUniqueOrThrow({ where: { id: request.params.id } })
    if (images !== undefined) {
      const oldImages = await transaction.productImage.findMany({
        where: { productId: request.params.id },
        select: { publicId: true },
      })
      oldPublicIds.push(...oldImages.map(({ publicId }) => publicId))
      await transaction.productImage.deleteMany({ where: { productId: request.params.id } })
      data.images = { create: images }
    }
    if (tagIds !== undefined) {
      await transaction.productTag.deleteMany({ where: { productId: request.params.id } })
      data.tags = {
        create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })),
      }
    }
    if (categoryId !== undefined) data.categoryId = categoryId
    if (brandId !== undefined) data.brandId = brandId
    return transaction.product.update({
      where: { id: request.params.id },
      data,
      include: productInclude,
    })
  })
  await destroyAssets(oldPublicIds)
  return sendSuccess(response, { product })
})

export const deleteProduct = catchAsync(async (request, response) => {
  const product = await prisma.product.findUnique({
    where: { id: request.params.id },
    include: {
      _count: { select: { orderItems: true } },
      images: { select: { publicId: true } },
    },
  })
  if (!product) throw new AppError('Product not found.', 404)
  if (product._count.orderItems > 0) {
    throw new AppError(
      'This product cannot be deleted because it is referenced by order history. Deactivate it instead.',
      409,
    )
  }
  await destroyAssets(product.images.map(({ publicId }) => publicId))
  await prisma.product.delete({ where: { id: request.params.id } })
  return sendSuccess(response, { message: 'Product deleted successfully.' })
})

export const updateProductStatus = catchAsync(async (request, response) => {
  const product = await prisma.product.update({
    where: { id: request.params.id },
    data: { active: request.body.active },
  })
  return sendSuccess(response, { product })
})

function taxonomyController(model, singular) {
  return {
    create: catchAsync(async (request, response) => {
      const record = await prisma[model].create({ data: request.body })
      return sendSuccess(response, { [singular]: record }, 201)
    }),
    update: catchAsync(async (request, response) => {
      const record = await prisma[model].update({
        where: { id: request.params.id },
        data: request.body,
      })
      return sendSuccess(response, { [singular]: record })
    }),
    remove: catchAsync(async (request, response) => {
      const record = await prisma[model].findUnique({
        where: { id: request.params.id },
        include: { _count: { select: { products: true } } },
      })
      if (!record) throw new AppError(`${singular} not found.`, 404)
      if (record._count.products > 0) {
        throw new AppError(
          `This ${singular} is used by products. Deactivate it instead.`,
          409,
        )
      }
      await destroyAssets([record.imagePublicId])
      await prisma[model].delete({ where: { id: request.params.id } })
      return sendSuccess(response, { message: `${singular} deleted successfully.` })
    }),
  }
}

export const categoryAdmin = taxonomyController('category', 'category')
export const brandAdmin = taxonomyController('brand', 'brand')
