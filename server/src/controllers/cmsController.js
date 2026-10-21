import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/cmsService.js'

export const banners = catchAsync(async (_request, response) =>
  sendSuccess(response, { banners: await service.listBanners() }),
)
