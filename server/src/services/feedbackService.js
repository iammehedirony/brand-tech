import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'

const publicReviewInclude = {
  user: { select: { id: true, name: true } },
}

const publicQuestionInclude = {
  user: { select: { id: true, name: true } },
}

async function ensureProduct(productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, active: true },
    select: { id: true },
  })
  if (!product) throw new AppError('Product not found.', 404)
}

export async function listReviews(productId) {
  await ensureProduct(productId)
  const reviews = await prisma.review.findMany({
    where: { productId, active: true },
    include: publicReviewInclude,
    orderBy: { createdAt: 'desc' },
  })
  const summary = reviews.reduce(
    (result, review) => {
      result.total += 1
      result.average += review.rating
      result.breakdown[review.rating] += 1
      return result
    },
    { total: 0, average: 0, breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
  )
  summary.average = summary.total
    ? Number((summary.average / summary.total).toFixed(2))
    : 0
  return { reviews, summary }
}

export async function createReview(userId, productId, data) {
  await ensureProduct(productId)
  const purchased = await prisma.order.findFirst({
    where: {
      userId,
      status: 'DELIVERED',
      items: { some: { productId } },
    },
    select: { id: true },
  })
  try {
    const review = await prisma.review.create({
      data: {
        ...data,
        productId,
        userId,
        verifiedPurchase: Boolean(purchased),
        active: true,
      },
      include: publicReviewInclude,
    })
    return review
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new AppError('You have already reviewed this product.', 409)
    }
    throw error
  }
}

export async function updateReview(userId, id, data) {
  const review = await prisma.review.findFirst({ where: { id, userId } })
  if (!review) throw new AppError('Review not found.', 404)
  return prisma.review.update({
    where: { id },
    data: { ...data, active: false },
    include: publicReviewInclude,
  })
}

export async function deleteReview(userId, id) {
  const result = await prisma.review.deleteMany({ where: { id, userId } })
  if (!result.count) throw new AppError('Review not found.', 404)
}

export async function listQuestions(productId) {
  await ensureProduct(productId)
  return prisma.question.findMany({
    where: { productId, active: true },
    include: publicQuestionInclude,
    orderBy: { createdAt: 'desc' },
  })
}

export async function createQuestion(userId, productId, question) {
  await ensureProduct(productId)
  return prisma.question.create({
    data: { productId, userId, question, active: true },
    include: publicQuestionInclude,
  })
}
