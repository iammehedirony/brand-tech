import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'

export const updateReviewStatus = catchAsync(async (request, response) => {
  const review = await prisma.review.update({
    where: { id: request.params.id },
    data: { active: request.body.active },
  }).catch((error) => {
    if (error?.code === 'P2025') throw new AppError('Review not found.', 404)
    throw error
  })
  return sendSuccess(response, { review })
})

export const deleteReview = catchAsync(async (request, response) => {
  const result = await prisma.review.deleteMany({ where: { id: request.params.id } })
  if (!result.count) throw new AppError('Review not found.', 404)
  return sendSuccess(response, { message: 'Review deleted successfully.' })
})

export const updateQuestion = catchAsync(async (request, response) => {
  const question = await prisma.question.update({
    where: { id: request.params.id },
    data: request.body,
  }).catch((error) => {
    if (error?.code === 'P2025') throw new AppError('Question not found.', 404)
    throw error
  })
  return sendSuccess(response, { question })
})
