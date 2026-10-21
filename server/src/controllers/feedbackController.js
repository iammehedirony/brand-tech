import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/feedbackService.js'

export const listReviews = catchAsync(async (request, response) =>
  sendSuccess(response, await service.listReviews(Number(request.params.productId))),
)

export const createReview = catchAsync(async (request, response) =>
  sendSuccess(
    response,
    { review: await service.createReview(request.user.id, Number(request.params.productId), request.body) },
    201,
  ),
)

export const updateReview = catchAsync(async (request, response) =>
  sendSuccess(response, {
    review: await service.updateReview(request.user.id, Number(request.params.id), request.body),
  }),
)

export const deleteReview = catchAsync(async (request, response) => {
  await service.deleteReview(request.user.id, Number(request.params.id))
  return sendSuccess(response, { message: 'Review deleted successfully.' })
})

export const listQuestions = catchAsync(async (request, response) =>
  sendSuccess(response, {
    questions: await service.listQuestions(Number(request.params.productId)),
  }),
)

export const createQuestion = catchAsync(async (request, response) =>
  sendSuccess(
    response,
    { question: await service.createQuestion(request.user.id, Number(request.params.productId), request.body.question) },
    201,
  ),
)
