import prisma from '../lib/prisma.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import { calculatePricing, validateCoupon } from '../services/pricingService.js'

const offerInclude = {
  products: { select: { productId: true } },
  categories: { select: { categoryId: true } },
}

export const listOffers = catchAsync(async (_request, response) => {
  const offers = await prisma.offer.findMany({
    where: { active: true, startsAt: { lte: new Date() }, endsAt: { gte: new Date() } },
    include: offerInclude,
    orderBy: { endsAt: 'asc' },
  })
  return sendSuccess(response, { offers })
})

export const getOffer = catchAsync(async (request, response) => {
  const offer = await prisma.offer.findFirst({
    where: { id: request.params.id, active: true },
    include: offerInclude,
  })
  if (!offer) return response.status(404).json({ success: false, error: { message: 'Offer not found.' } })
  return sendSuccess(response, { offer })
})

export const validateCouponCode = catchAsync(async (request, response) => {
  const result = await validateCoupon(
    request.body.code,
    request.body.items,
    request.user?.id || null,
  )
  return sendSuccess(response, result)
})

export const previewPricing = catchAsync(async (request, response) => {
  const coupon = request.body.couponCode
    ? (await validateCoupon(request.body.couponCode, request.body.items, request.user?.id || null)).coupon
    : null
  return sendSuccess(response, {
    pricing: await calculatePricing(request.body.items, coupon),
  })
})
