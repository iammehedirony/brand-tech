import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/orderService.js'

export const list = catchAsync(async (_request, response) =>
  sendSuccess(response, { orders: await service.adminListOrders() }),
)

export const get = catchAsync(async (request, response) =>
  sendSuccess(response, { order: await service.adminGetOrder(request.params.id) }),
)

export const updateStatus = catchAsync(async (request, response) => {
  const order = await prisma.order.findUnique({ where: { id: request.params.id } })
  if (!order) throw new AppError('Order not found.', 404)
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: request.body.status,
      history: { create: { status: request.body.status, note: request.body.note || 'Status updated by admin.' } },
    },
    include: { history: { orderBy: { createdAt: 'asc' } } },
  })
  return sendSuccess(response, { order: updated })
})

export const updatePaymentStatus = catchAsync(async (request, response) => {
  const order = await prisma.order.findUnique({ where: { id: request.params.id } })
  if (!order) throw new AppError('Order not found.', 404)
  if (request.body.paymentStatus === 'PAID' && order.paymentMethod === 'BKASH' && !order.transactionRef) {
    throw new AppError('A bKash TrxID is required before marking this order as paid.', 400)
  }
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: request.body.paymentStatus,
      ...(request.body.note ? { note: `${order.note ? `${order.note}\n` : ''}Payment: ${request.body.note}` } : {}),
    },
  })
  return sendSuccess(response, { order: updated })
})
