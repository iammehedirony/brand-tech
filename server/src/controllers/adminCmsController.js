import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/cmsService.js'

export const createBanner = catchAsync(async (request, response) =>
  sendSuccess(response, {
    banner: await service.createBanner(request.body, request.file),
  }, 201),
)

export const updateBanner = catchAsync(async (request, response) =>
  sendSuccess(response, {
    banner: await service.updateBanner(request.params.id, request.body, request.file),
  }),
)

export const deleteBanner = catchAsync(async (request, response) => {
  await service.deleteBanner(request.params.id)
  return sendSuccess(response, { message: 'Banner deleted successfully.' })
})

export const createFaq = catchAsync(async (request, response) =>
  sendSuccess(response, { faq: await service.createFaq(request.body) }, 201),
)

export const updateFaq = catchAsync(async (request, response) =>
  sendSuccess(response, { faq: await service.updateFaq(request.params.id, request.body) }),
)

export const deleteFaq = catchAsync(async (request, response) => {
  await service.deleteFaq(request.params.id)
  return sendSuccess(response, { message: 'FAQ deleted successfully.' })
})

export const getSettings = catchAsync(async (_request, response) =>
  sendSuccess(response, { settings: await service.getSettings() }),
)

export const updateSettings = catchAsync(async (request, response) =>
  sendSuccess(response, { settings: await service.updateSettings(request.body) }),
)
