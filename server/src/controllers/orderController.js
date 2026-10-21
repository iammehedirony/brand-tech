import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/orderService.js'
import AppError from '../utils/AppError.js'
import { sendOrderNotifications } from '../services/emailService.js'

export const preview = catchAsync(async (request, response) =>
  sendSuccess(response, await service.previewCheckout(request.user.id, request.body)),
)

export const create = catchAsync(async (request, response) => {
  const idempotencyKey = request.get('idempotency-key')
  if (idempotencyKey && (idempotencyKey.length < 8 || idempotencyKey.length > 128)) {
    throw new AppError('Idempotency-Key must be between 8 and 128 characters.', 400)
  }
  const result = await service.createOrder(request.user.id, request.body, {
    idempotencyKey,
    requestId: request.id,
  })
  if (result.created) {
    await sendOrderNotifications(result.order.id, request.id)
  }
  return sendSuccess(response, { order: result.order }, result.created ? 201 : 200)
})

export const list = catchAsync(async (request, response) =>
  sendSuccess(response, { orders: await service.listOrders(request.user.id) }),
)

export const get = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.getOrder(request.user.id, request.params.id) }),
)

export const cancel = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.cancelOrder(request.user.id, request.params.id) }),
)
