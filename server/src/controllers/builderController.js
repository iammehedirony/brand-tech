import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import { findBuilderProducts, validateBuild } from '../services/builderService.js'

const productInclude = {
  images: { orderBy: { sortOrder: 'asc' } },
  builderParts: true,
}

export const listParts = catchAsync(async (request, response) => {
  const where = { active: true }
  if (request.params.partType) {
    where.part = request.params.partType.toUpperCase()
  }
  const products = await prisma.product.findMany({
    where,
    include: productInclude,
    orderBy: { name: 'asc' },
  })
  return sendSuccess(response, { parts: products })
})

async function validatedInput(request) {
  const ids = [...new Set(Object.values(request.body.selections).map(Number))]
  const products = await findBuilderProducts(ids)
  if (products.length !== ids.length) {
    throw new AppError('One or more selected products are unavailable.', 400)
  }
  return { products, result: validateBuild(products, request.body.selections, request.body.quantities) }
}

export const validate = catchAsync(async (request, response) => {
  const { result } = await validatedInput(request)
  return sendSuccess(response, {
    isCompatible: result.isCompatible,
    errors: result.errors,
    warnings: result.warnings,
    estimatedWattage: result.estimatedWattage,
    recommendedPsu: result.recommendedPsu,
    missingMandatoryComponents: result.missingMandatoryComponents,
    totalEstimatedPrice: result.totalEstimatedPrice,
  })
})

export const estimate = catchAsync(async (request, response) => {
  const { result } = await validatedInput(request)
  return sendSuccess(response, {
    totalEstimatedPrice: result.totalEstimatedPrice,
    estimatedWattage: result.estimatedWattage,
    recommendedPsu: result.recommendedPsu,
    items: result.products.map(({ product, quantity }) => ({
      slot: product.part,
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: Number(product.price),
      total: Number(product.price) * quantity,
    })),
  })
})

export const listBuilds = catchAsync(async (request, response) => {
  const builds = await prisma.build.findMany({
    where: { userId: request.user.id },
    orderBy: { updatedAt: 'desc' },
  })
  return sendSuccess(response, { builds })
})

export const getBuild = catchAsync(async (request, response) => {
  const build = await prisma.build.findFirst({
    where: { id: request.params.id, userId: request.user.id },
  })
  if (!build) throw new AppError('Build not found.', 404)
  return sendSuccess(response, { build })
})

export const createBuild = catchAsync(async (request, response) => {
  const { result } = await validatedInput(request)
  const build = await prisma.build.create({
    data: {
      userId: request.user.id,
      name: request.body.name,
      selections: request.body.selections,
      quantities: request.body.quantities,
      total: result.totalEstimatedPrice,
    },
  })
  return sendSuccess(response, { build, validation: result }, 201)
})

export const updateBuild = catchAsync(async (request, response) => {
  const existing = await prisma.build.findFirst({
    where: { id: request.params.id, userId: request.user.id },
  })
  if (!existing) throw new AppError('Build not found.', 404)
  const next = { ...existing, ...request.body }
  const { result } = await validatedInput({ body: next })
  const build = await prisma.build.update({
    where: { id: existing.id },
    data: {
      ...(request.body.name ? { name: request.body.name } : {}),
      ...(request.body.selections ? { selections: request.body.selections } : {}),
      ...(request.body.quantities ? { quantities: request.body.quantities } : {}),
      total: result.totalEstimatedPrice,
    },
  })
  return sendSuccess(response, { build, validation: result })
})

export const deleteBuild = catchAsync(async (request, response) => {
  const result = await prisma.build.deleteMany({
    where: { id: request.params.id, userId: request.user.id },
  })
  if (!result.count) throw new AppError('Build not found.', 404)
  return sendSuccess(response, { message: 'Build deleted successfully.' })
})
