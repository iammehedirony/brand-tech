import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { getPaginationMeta } from '../utils/pagination.js'
import { sendSuccess } from '../utils/response.js'
import {
  categorySubtreeProductCounts,
  descendantCategoryIds,
  visibleCategoryIds,
} from '../utils/categoryVisibility.js'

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
  flashSale: true,
  flashSaleEndsAt: true,
  part: true,
  warranty: true,
  categoryLinks: { select: categoryLinkSelect },
  brand: true,
  images: { orderBy: { sortOrder: 'asc' } },
  tags: { include: { tag: true } },
  createdAt: true,
  updatedAt: true,
}

function serializeProduct(product) {
  const { categoryLinks = [], ...data } = product
  const categories = categoryLinks
    .slice()
    .sort(
      (first, second) => Number(second.isPrimary) - Number(first.isPrimary),
    )
    .map(({ category, isPrimary }) => ({ ...category, isPrimary }))
  return {
    ...data,
    flashSale:
      product.flashSale === true &&
      (!product.flashSaleEndsAt || product.flashSaleEndsAt > new Date()),
    tags:
      product.tags
        ?.map(({ tag }) => tag)
        .filter((tag) => tag.active !== false) || [],
    categories,
  }
}

function serializeBrand(brand) {
  const { imagePublicId, ...data } = brand
  return data
}

async function loadCategoryState() {
  const categories = await prisma.category.findMany({
    select: { id: true, parentId: true, slug: true, name: true, active: true },
  })
  return { categories, visible: visibleCategoryIds(categories) }
}

async function productWhere(query, includeInactive = false, state = null) {
  const where = includeInactive ? {} : { active: true }
  const categoryState =
    !includeInactive || query.category
      ? state || (await loadCategoryState())
      : null
  if (query.category) {
    const category = categoryState.categories.find(
      (item) =>
        item.slug === query.category &&
        item.active &&
        categoryState.visible.has(item.id),
    )
    const categoryIds = category
      ? descendantCategoryIds(categoryState.categories, category.id, {
          visibleOnly: true,
        })
      : []
    where.categoryLinks = { some: { categoryId: { in: categoryIds } } }
  } else if (!includeInactive) {
    where.categoryLinks = {
      some: { categoryId: { in: [...categoryState.visible] } },
    }
  }
  if (query.brand) {
    where.brand = { slug: query.brand, active: true }
  }
  if (query.part) where.part = query.part
  if (query.stockOnly) where.stock = { gt: 0 }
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

async function loadProductFacets(filters, state) {
  const facetWhere = await productWhere(
    { ...filters, category: undefined },
    false,
    state,
  )
  const matching = await prisma.product.findMany({
    where: facetWhere,
    select: { categoryLinks: { select: { categoryId: true } } },
  })
  const counts = categorySubtreeProductCounts(
    state.categories,
    matching.map((product) => ({
      active: true,
      categoryIds: product.categoryLinks.map(({ categoryId }) => categoryId),
    })),
  )
  const categoryCounts = {}
  for (const category of state.categories) {
    if (!category.active || !state.visible.has(category.id)) continue
    categoryCounts[category.name] = counts.get(category.id) || 0
  }
  return { total: matching.length, categoryCounts }
}

export const listProducts = catchAsync(async (request, response) => {
  const { page, limit, sort, ...filters } =
    request.validatedQuery || request.query
  const skip = (page - 1) * limit
  const state = await loadCategoryState()
  const where = await productWhere(filters, false, state)
  const facets = await loadProductFacets(filters, state)
  if (sort === 'discount') {
    const matching = await prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: { createdAt: 'desc' },
    })
    const discountRatio = (product) => {
      const price = Number(product.price) || 0
      const compareAtPrice = Number(product.compareAtPrice) || 0
      if (compareAtPrice <= price || compareAtPrice <= 0) return 0
      return (compareAtPrice - price) / compareAtPrice
    }
    const sortedProducts = matching
      .map(serializeProduct)
      .sort((first, second) => discountRatio(second) - discountRatio(first))
    return sendSuccess(
      response,
      { products: sortedProducts.slice(skip, skip + limit), facets },
      200,
      getPaginationMeta({ page, limit, total: sortedProducts.length }),
    )
  }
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
    { products: products.map(serializeProduct), facets },
    200,
    getPaginationMeta({ page, limit, total }),
  )
})

export const getProduct = catchAsync(async (request, response) => {
  const state = await loadCategoryState()
  const product = await prisma.product.findFirst({
    where: {
      id: request.params.id,
      active: true,
      categoryLinks: {
        some: { categoryId: { in: [...state.visible] } },
      },
    },
    include: productInclude,
  })
  if (!product) throw new AppError('Product not found.', 404)
  return sendSuccess(response, { product: serializeProduct(product) })
})

export const getProductBySlug = catchAsync(async (request, response) => {
  const state = await loadCategoryState()
  const product = await prisma.product.findFirst({
    where: {
      slug: request.params.slug,
      active: true,
      categoryLinks: {
        some: { categoryId: { in: [...state.visible] } },
      },
    },
    include: productInclude,
  })
  if (!product) throw new AppError('Product not found.', 404)
  return sendSuccess(response, { product: serializeProduct(product) })
})

export const searchProducts = listProducts

export const listCategories = catchAsync(async (_request, response) => {
  const state = await loadCategoryState()
  const [categories, productLinks] = await Promise.all([
    prisma.category.findMany({
      where: { id: { in: [...state.visible] } },
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        brands: {
          where: { active: true },
          select: { id: true, name: true, slug: true },
          orderBy: { name: 'asc' },
        },
        _count: {
          select: { brands: true, children: true },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.product.findMany({
      where: {
        active: true,
        categoryLinks: {
          some: { categoryId: { in: [...state.visible] } },
        },
      },
      select: {
        active: true,
        categoryLinks: { select: { categoryId: true } },
      },
    }),
  ])
  const productCounts = categorySubtreeProductCounts(
    state.categories,
    productLinks.map((product) => ({
      active: product.active,
      categoryIds: product.categoryLinks.map((link) => link.categoryId),
    })),
  )
  return sendSuccess(response, {
    categories: categories.map((category) => ({
      ...category,
      _count: {
        ...category._count,
        products: productCounts.get(category.id) || 0,
      },
    })),
  })
})

export const getCategory = catchAsync(async (request, response) => {
  const state = await loadCategoryState()
  const current = state.categories.find(
    (category) =>
      category.slug === request.params.slug &&
      category.active &&
      state.visible.has(category.id),
  )
  if (!current) throw new AppError('Category not found.', 404)

  const categoryIds = descendantCategoryIds(state.categories, current.id, {
    visibleOnly: true,
  })
  const category = await prisma.category.findUnique({
    where: { id: current.id },
    include: {
      parent: { select: { id: true, name: true, slug: true } },
      children: {
        where: { id: { in: [...state.visible] } },
        include: {
          _count: { select: { brands: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      brands: {
        where: { active: true },
        orderBy: { name: 'asc' },
      },
    },
  })
  if (!category) throw new AppError('Category not found.', 404)

  const products = await prisma.product.findMany({
    where: {
      active: true,
      categoryLinks: { some: { categoryId: { in: categoryIds } } },
    },
    select: productSelect,
    orderBy: { createdAt: 'desc' },
  })
  const childProductCounts = categorySubtreeProductCounts(
    state.categories,
    products.map((product) => ({
      active: product.active,
      categoryIds: product.categoryLinks.map(({ category }) => category.id),
    })),
  )
  const brandProducts = await prisma.product.findMany({
    where: {
      active: true,
      brandId: { not: null },
      categoryLinks: { some: { categoryId: { in: categoryIds } } },
    },
    select: { brandId: true },
  })
  const brandCounts = new Map()
  for (const { brandId } of brandProducts) {
    brandCounts.set(brandId, (brandCounts.get(brandId) || 0) + 1)
  }

  return sendSuccess(response, {
    category: {
      ...category,
      children: category.children.map((child) => ({
        ...child,
        _count: {
          ...child._count,
          products: childProductCounts.get(child.id) || 0,
        },
      })),
      brands: category.brands.map((brand) => ({
        ...brand,
        _count: { products: brandCounts.get(brand.id) || 0 },
      })),
      products: products.map(serializeProduct),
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
  const state = await loadCategoryState()
  const brand = await prisma.brand.findFirst({
    where: { slug: request.params.slug, active: true },
    include: {
      categories: {
        where: { active: true, id: { in: [...state.visible] } },
        select: { id: true, name: true, slug: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      },
      products: {
        where: {
          active: true,
          categoryLinks: {
            some: { categoryId: { in: [...state.visible] } },
          },
        },
        select: productSelect,
      },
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
