import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/cmsService.js'

export const home = catchAsync(async (_request, response) =>
  sendSuccess(response, await service.getHome()),
)

export const banners = catchAsync(async (_request, response) =>
  sendSuccess(response, { banners: await service.listBanners() }),
)

export const faqs = catchAsync(async (_request, response) =>
  sendSuccess(response, { faqs: await service.listFaqs() }),
)

export const showrooms = catchAsync(async (_request, response) =>
  sendSuccess(response, { showrooms: await service.listShowrooms() }),
)

export const page = catchAsync(async (request, response) =>
  sendSuccess(response, { page: await service.getPage(request.params.slug) }),
)
