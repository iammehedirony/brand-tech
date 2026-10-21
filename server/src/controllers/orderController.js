import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/orderService.js'

export const preview = catchAsync(async (request, response) =>
  sendSuccess(response, await service.previewCheckout(request.user.id, request.body)),
)

export const create = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.createOrder(request.user.id, request.body) }, 201),
)

export const list = catchAsync(async (request, response) =>
  sendSuccess(response, { orders: await service.listOrders(request.user.id) }),
)

export const get = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.getOrder(request.user.id, request.params.id) }),
)

export const cancel = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.cancelOrder(request.user.id, request.params.id) }),
)
