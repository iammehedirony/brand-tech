import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import {
  destroyAsset,
  destroyAssets,
  uploadBuffer,
} from '../utils/cloudinaryUpload.js'
import { assertValidCategoryParent } from '../utils/categoryHierarchy.js'
import {
  assertBrandMatchesCategories,
  assertCategoriesExist,
  resolveCategorySelection,
  syncProductCategories,
} from '../utils/productCategories.js'
import { orderProductImages } from '../utils/productImages.js'

const categoryLinkSelect = {
  isPrimary: true,
  category: true,
}

const productInclude = {
  categoryLinks: { select: categoryLinkSelect },
  brand: true,
  images: { orderBy: { sortOrder: 'asc' } },
  tags: { include: { tag: true } },
}

function serializeProduct(product) {
  const { categoryLinks = [], ...data } = product
  return {
    ...data,
    flashSaleActive:
      product.flashSale === true &&
      (!product.flashSaleEndsAt || product.flashSaleEndsAt > new Date()),
    tags: product.tags?.map(({ tag }) => tag) || [],
    categories: categoryLinks
      .slice()
      .sort(
        (first, second) => Number(second.isPrimary) - Number(first.isPrimary),
      )
      .map(({ category, isPrimary }) => ({ ...category, isPrimary })),
  }
}

export const listProducts = catchAsync(async (_request, response) => {
  const products = await prisma.product.findMany({
    include: productInclude,
    orderBy: { createdAt: 'desc' },
  })
  return sendSuccess(response, { products: products.map(serializeProduct) })
})

function productData(body, selection) {
  const {
    images = [],
    existingImages: _existingImages,
    imageOrder: _imageOrder,
    tagIds = [],
    categoryIds: _categoryIds,
    primaryCategoryId: _primaryCategoryId,
    brandId,
    ...data
  } = body
  return {
    ...data,
    brandId: brandId ?? null,
    images: {
      create: images,
    },
    tags: {
      create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })),
    },
    categoryLinks: {
      create: selection.categoryIds.map((categoryId) => ({
        categoryId,
        isPrimary: categoryId === selection.primaryCategoryId,
      })),
    },
  }
}

async function uploadProductImages(files, folder, altText) {
  const images = []
  const publicIds = []
  try {
    for (const [index, file] of files.entries()) {
      const result = await uploadBuffer(file.buffer, { folder })
      publicIds.push(result.public_id)
      images.push({
        url: result.secure_url,
        publicId: result.public_id,
        altText: altText || null,
        sortOrder: index,
      })
    }
  } catch (error) {
    await destroyAssets(publicIds)
    throw error
  }
  return { images, publicIds }
}

export const createProduct = catchAsync(async (request, response) => {
  const existingImages = request.body.existingImages ?? request.body.images ?? []
  const files = request.files || []
  if (existingImages.length + files.length === 0) {
    throw new AppError('At least one product image is required.', 400)
  }
  const selection = resolveCategorySelection(
    request.body.categoryIds ?? [],
    request.body.primaryCategoryId ?? null,
  )
  await assertCategoriesExist(prisma, selection.categoryIds)
  await assertBrandMatchesCategories(
    prisma,
    request.body.brandId,
    selection.categoryIds,
  )
  const uploaded = await uploadProductImages(
    files,
    'brandtech/products',
    request.body.name,
  )
  const orderedImages = orderProductImages({
    existingImages,
    uploadedImages: uploaded.images,
    imageOrder: request.body.imageOrder,
  })

  try {
    const product = await prisma.product.create({
      data: productData(
        {
          ...request.body,
          images: orderedImages,
        },
        selection,
      ),
      include: productInclude,
    })
    return sendSuccess(response, { product: serializeProduct(product) }, 201)
  } catch (error) {
    await destroyAssets(uploaded.publicIds)
    throw error
  }
})

export const updateProduct = catchAsync(async (request, response) => {
  const {
    existingImages,
    images,
    imageOrder,
    tagIds,
    categoryIds,
    primaryCategoryId,
    brandId,
    ...data
  } = request.body
  const keepImages = [...(existingImages ?? images ?? [])]
  const files = request.files || []
  const replaceImages =
    existingImages !== undefined ||
    images !== undefined ||
    files.length > 0

  if (replaceImages && keepImages.length === 0 && files.length === 0) {
    throw new AppError('At least one product image is required.', 400)
  }

  const current = await prisma.product.findUnique({
    where: { id: request.params.id },
    select: {
      id: true,
      brandId: true,
      categoryLinks: {
        select: { categoryId: true, isPrimary: true },
      },
    },
  })
  if (!current) throw new AppError('Product not found.', 404)

  const currentCategoryIds = current.categoryLinks.map(
    (link) => link.categoryId,
  )
  const currentPrimaryCategoryId =
    current.categoryLinks.find((link) => link.isPrimary)?.categoryId ?? null

  let selection = null
  if (categoryIds !== undefined || primaryCategoryId !== undefined) {
    selection = resolveCategorySelection(
      categoryIds ?? currentCategoryIds,
      primaryCategoryId ?? null,
      currentPrimaryCategoryId,
    )
    await assertCategoriesExist(prisma, selection.categoryIds)
  }

  const effectiveCategoryIds = selection?.categoryIds ?? currentCategoryIds
  const effectiveBrandId = brandId !== undefined ? brandId : current.brandId
  if (selection || brandId !== undefined) {
    await assertBrandMatchesCategories(
      prisma,
      effectiveBrandId,
      effectiveCategoryIds,
    )
  }

  const uploaded = replaceImages
    ? await uploadProductImages(
        files,
        `brandtech/products/${request.params.id}`,
        request.body.name,
      )
    : { images: [], publicIds: [] }
  const orderedImages = orderProductImages({
    existingImages: keepImages,
    uploadedImages: uploaded.images,
    imageOrder,
  })

  const oldPublicIds = []
  let product
  try {
    product = await prisma.$transaction(async (transaction) => {
      await transaction.product.findUniqueOrThrow({ where: { id: request.params.id } })
      if (replaceImages) {
        const oldImages = await transaction.productImage.findMany({
          where: { productId: request.params.id },
          select: { publicId: true, url: true },
        })
        const oldByUrl = new Map(oldImages.map((image) => [image.url, image]))
        const nextImages = orderedImages.map((image) => ({
          ...image,
          publicId: image.publicId ?? oldByUrl.get(image.url)?.publicId ?? null,
        }))
        const keptUrls = new Set(nextImages.map(({ url }) => url))
        oldPublicIds.push(
          ...oldImages
            .filter(({ url }) => !keptUrls.has(url))
            .map(({ publicId }) => publicId),
        )
        await transaction.productImage.deleteMany({
          where: { productId: request.params.id },
        })
        data.images = { create: nextImages }
      }
      if (tagIds !== undefined) {
        await transaction.productTag.deleteMany({ where: { productId: request.params.id } })
        data.tags = {
          create: tagIds.map((tagId) => ({ tag: { connect: { id: tagId } } })),
        }
      }
      if (selection) {
        await syncProductCategories(
          transaction,
          request.params.id,
          selection.categoryIds,
          selection.primaryCategoryId,
        )
      }
      if (brandId !== undefined) data.brandId = brandId
      return transaction.product.update({
        where: { id: request.params.id },
        data,
        include: productInclude,
      })
    })
  } catch (error) {
    await destroyAssets(uploaded.publicIds)
    throw error
  }

  await destroyAssets(oldPublicIds)
  return sendSuccess(response, { product: serializeProduct(product) })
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

function brandFolder(id) {
  return id ? `brandtech/brands/${id}` : 'brandtech/brands'
}

async function uploadTaxonomyImage(file, folder) {
  const result = await uploadBuffer(file.buffer, { folder })
  return {
    imageUrl: result.secure_url,
    imagePublicId: result.public_id,
  }
}

async function assertCategoryParent(categoryId, parentId) {
  if (parentId === undefined || parentId === null) return

  const categories = await prisma.category.findMany({
    select: { id: true, parentId: true },
  })
  assertValidCategoryParent(categories, categoryId, parentId)
}

function taxonomyData(model, body, relations, mode) {
  const data = { ...body }
  const operation = mode === 'create' ? 'connect' : 'set'

  if (model === 'brand' && relations.categoryIds !== undefined) {
    data.categories = {
      [operation]: relations.categoryIds.map((id) => ({ id })),
    }
  }

  if (model === 'category' && relations.brandIds !== undefined) {
    data.brands = {
      [operation]: relations.brandIds.map((id) => ({ id })),
    }
  }

  return data
}

function taxonomyController(model, singular, { withImage = false } = {}) {
  return {
    create: catchAsync(async (request, response) => {
      const { categoryIds, brandIds, ...body } = request.body
      if (model === 'category') await assertCategoryParent(null, body.parentId)

      let uploaded
      try {
        if (withImage && request.file) {
          uploaded = await uploadTaxonomyImage(request.file, brandFolder())
        }
        const record = await prisma[model].create({
          data: {
            ...taxonomyData(model, body, { categoryIds, brandIds }, 'create'),
            ...uploaded,
          },
        })
        return sendSuccess(response, { [singular]: record }, 201)
      } catch (error) {
        if (uploaded) await destroyAsset(uploaded.imagePublicId)
        throw error
      }
    }),
    update: catchAsync(async (request, response) => {
      const current = await prisma[model].findUnique({
        where: { id: request.params.id },
      })
      if (!current) throw new AppError(`${singular} not found.`, 404)

      const { removeImage, categoryIds, brandIds, ...body } = request.body
      if (model === 'category' && body.parentId !== undefined) {
        await assertCategoryParent(request.params.id, body.parentId)
      }
      const shouldRemoveImage = withImage && removeImage === true && !request.file
      let uploaded
      try {
        if (withImage && request.file) {
          uploaded = await uploadTaxonomyImage(
            request.file,
            brandFolder(request.params.id),
          )
        }
        const record = await prisma[model].update({
          where: { id: request.params.id },
          data: {
            ...taxonomyData(model, body, { categoryIds, brandIds }, 'update'),
            ...uploaded,
            ...(shouldRemoveImage ? { imageUrl: null, imagePublicId: null } : {}),
          },
        })
        if (uploaded || shouldRemoveImage) await destroyAsset(current.imagePublicId)
        return sendSuccess(response, { [singular]: record })
      } catch (error) {
        if (uploaded) await destroyAsset(uploaded.imagePublicId)
        throw error
      }
    }),
    remove: catchAsync(async (request, response) => {
      const record = await prisma[model].findUnique({
        where: { id: request.params.id },
        include: {
          _count: {
            select:
              model === 'category'
                ? { productLinks: true, children: true }
                : { products: true },
          },
        },
      })
      if (!record) throw new AppError(`${singular} not found.`, 404)
      if (
        (model === 'category'
          ? record._count.productLinks
          : record._count.products) > 0
      ) {
        throw new AppError(
          `This ${singular} is used by products. Deactivate it instead.`,
          409,
        )
      }
      if (model === 'category' && record._count.children > 0) {
        throw new AppError(
          'This category has subcategories. Move or delete them first.',
          409,
        )
      }
      if (withImage) await destroyAssets([record.imagePublicId])
      await prisma[model].delete({ where: { id: request.params.id } })
      return sendSuccess(response, { message: `${singular} deleted successfully.` })
    }),
  }
}

export const categoryAdmin = taxonomyController('category', 'category')
export const brandAdmin = taxonomyController('brand', 'brand', { withImage: true })
