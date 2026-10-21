import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'

function offerData(body) {
  const { productIds = [], categoryIds = [], ...data } = body
  return {
    ...data,
    percentOff: data.percentOff ?? null,
    amountOff: data.amountOff ?? null,
    products: { create: productIds.map((productId) => ({ product: { connect: { id: productId } } })) },
    categories: { create: categoryIds.map((categoryId) => ({ category: { connect: { id: categoryId } } })) },
  }
}

export const createOffer = catchAsync(async (request, response) => {
  const offer = await prisma.offer.create({ data: offerData(request.body) })
  return sendSuccess(response, { offer }, 201)
})

export const updateOffer = catchAsync(async (request, response) => {
  const { productIds, categoryIds, ...data } = request.body
  const offer = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.offer.findUnique({ where: { id: request.params.id } })
    if (!existing) throw new AppError('Offer not found.', 404)
    if (productIds !== undefined) {
      await transaction.productOffer.deleteMany({ where: { offerId: existing.id } })
      data.products = { create: productIds.map((productId) => ({ product: { connect: { id: productId } } })) }
    }
    if (categoryIds !== undefined) {
      await transaction.categoryOffer.deleteMany({ where: { offerId: existing.id } })
      data.categories = { create: categoryIds.map((categoryId) => ({ category: { connect: { id: categoryId } } })) }
    }
    return transaction.offer.update({ where: { id: existing.id }, data })
  })
  return sendSuccess(response, { offer })
})

export const deleteOffer = catchAsync(async (request, response) => {
  await prisma.offer.delete({ where: { id: request.params.id } })
  return sendSuccess(response, { message: 'Offer deleted successfully.' })
})

export const createCoupon = catchAsync(async (request, response) => {
  const coupon = await prisma.coupon.create({ data: request.body })
  return sendSuccess(response, { coupon }, 201)
})

export const updateCoupon = catchAsync(async (request, response) => {
  const coupon = await prisma.coupon.update({ where: { id: request.params.id }, data: request.body })
  return sendSuccess(response, { coupon })
})

export const deleteCoupon = catchAsync(async (request, response) => {
  await prisma.coupon.delete({ where: { id: request.params.id } })
  return sendSuccess(response, { message: 'Coupon deleted successfully.' })
})
