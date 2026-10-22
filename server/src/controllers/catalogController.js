import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { getPaginationMeta } from '../utils/pagination.js'
import { sendSuccess } from '../utils/response.js'

const productInclude = {
  category: true,
  brand: true,
  images: { orderBy: { sortOrder: 'asc' } },
  tags: { include: { tag: true } },
}

const productSelect = {
  id: true,
  name: true,
  slug: true,
  code: true,
  description: true,
  features: true,
  specifications: true,
  price: true,
  compareAtPrice: true,
  stock: true,
  active: true,
  part: true,
  warranty: true,
  category: true,
  brand: true,
  images: { orderBy: { sortOrder: 'asc' } },
  tags: { include: { tag: true } },
  createdAt: true,
  updatedAt: true,
}

function serializeProduct(product) {
  return {
    ...product,
    tags: product.tags?.map(({ tag }) => tag) || [],
  }
}

function serializeBrand(brand) {
  const { imagePublicId, ...data } = brand
  return data
}

function productWhere(query, includeInactive = false) {
  const where = includeInactive ? {} : { active: true }
  if (query.category) {
    where.category = { slug: query.category, active: true }
  }
  if (query.brand) {
    where.brand = { slug: query.brand, active: true }
  }
  if (query.part) where.part = query.part
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {}
    if (query.minPrice !== undefined) where.price.gte = query.minPrice
    if (query.maxPrice !== undefined) where.price.lte = query.maxPrice
  }
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { code: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
    ]
  }
  return where
}

function orderBy(sort) {
  return {
    newest: { createdAt: 'desc' },
    price_asc: { price: 'asc' },
    price_desc: { price: 'desc' },
    name_asc: { name: 'asc' },
  }[sort] || { createdAt: 'desc' }
}

export const listProducts = catchAsync(async (request, response) => {
  const { page, limit, sort, ...filters } =
    request.validatedQuery || request.query
  const skip = (page - 1) * limit
  const where = productWhere(filters)
  const products = await prisma.product.findMany({
    where,
    select: productSelect,
    skip,
    take: limit,
    orderBy: orderBy(sort),
  })
  const total = await prisma.product.count({ where })
  return sendSuccess(
    response,
    { products: products.map(serializeProduct) },
    200,
    getPaginationMeta({ page, limit, total }),
  )
})

export const getProduct = catchAsync(async (request, response) => {
  const product = await prisma.product.findFirst({
    where: { id: request.params.id, active: true },
    include: productInclude,
  })
  if (!product) throw new AppError('Product not found.', 404)
  return sendSuccess(response, { product: serializeProduct(product) })
})

export const getProductBySlug = catchAsync(async (request, response) => {
  const product = await prisma.product.findFirst({
    where: { slug: request.params.slug, active: true },
    include: productInclude,
  })
  if (!product) throw new AppError('Product not found.', 404)
  return sendSuccess(response, { product: serializeProduct(product) })
})

export const searchProducts = listProducts

export const listCategories = catchAsync(async (_request, response) => {
  const categories = await prisma.category.findMany({
    where: { active: true },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      brands: {
        where: { active: true },
        select: { id: true, name: true, slug: true },
        orderBy: { name: 'asc' },
      },
      _count: { select: { products: true, brands: true, children: true } },
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })
  return sendSuccess(response, { categories })
})

export const getCategory = catchAsync(async (request, response) => {
  const category = await prisma.category.findFirst({
    where: { slug: request.params.slug, active: true },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: {
        where: { active: true },
        include: { _count: { select: { products: true, brands: true } } },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      brands: {
        where: { active: true },
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' },
      },
      products: { where: { active: true }, select: productSelect },
    },
  })
  if (!category) throw new AppError('Category not found.', 404)
  return sendSuccess(response, {
    category: {
      ...category,
      products: category.products.map(serializeProduct),
    },
  })
})

export const listBrands = catchAsync(async (_request, response) => {
  const brands = await prisma.brand.findMany({
    where: { active: true },
    include: {
      categories: {
        where: { active: true },
        select: { id: true, name: true, slug: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
    },
    orderBy: { name: 'asc' },
  })
  return sendSuccess(response, { brands: brands.map(serializeBrand) })
})

export const getBrand = catchAsync(async (request, response) => {
  const brand = await prisma.brand.findFirst({
    where: { slug: request.params.slug, active: true },
    include: {
      categories: {
        where: { active: true },
        select: { id: true, name: true, slug: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      products: { where: { active: true }, select: productSelect },
    },
  })
  if (!brand) throw new AppError('Brand not found.', 404)
  return sendSuccess(response, {
    brand: {
      ...serializeBrand(brand),
      products: brand.products.map(serializeProduct),
    },
  })
})

export const listTags = catchAsync(async (_request, response) => {
  const tags = await prisma.tag.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
  })
  return sendSuccess(response, { tags })
})
