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
