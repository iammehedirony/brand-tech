import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/reportService.js'

function pagination(query) {
  return {
    ...query,
    skip: (query.page - 1) * query.limit,
  }
}

export const summary = catchAsync(async (_request, response) =>
  sendSuccess(response, await service.dashboardSummary()),
)

export const sales = catchAsync(async (request, response) =>
  sendSuccess(response, { report: await service.salesReport(request.validatedQuery) }),
)

export const orders = catchAsync(async (request, response) =>
  sendSuccess(response, await service.ordersReport(pagination(request.validatedQuery))),
)

export const products = catchAsync(async (request, response) =>
  sendSuccess(response, { products: await service.productsReport(request.validatedQuery) }),
)

export const lowStock = catchAsync(async (request, response) =>
  sendSuccess(response, await service.lowStockProducts(pagination(request.validatedQuery))),
)
