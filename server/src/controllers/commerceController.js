import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import * as service from '../services/commerceService.js'

const userId = (request) => request.user.id

export const getCart = catchAsync(async (request, response) => sendSuccess(response, await service.getCart(userId(request))))
export const addCartItem = catchAsync(async (request, response) => sendSuccess(response, await service.addCartItem(userId(request), request.body.productId, request.body.quantity), 201))
export const updateCartItem = catchAsync(async (request, response) => sendSuccess(response, await service.updateCartItem(userId(request), Number(request.params.productId), request.body.quantity)))
export const removeCartItem = catchAsync(async (request, response) => sendSuccess(response, await service.removeCartItem(userId(request), Number(request.params.productId))))
export const clearCart = catchAsync(async (request, response) => sendSuccess(response, await service.clearCart(userId(request))))
export const mergeGuestCart = catchAsync(async (request, response) => sendSuccess(response, await service.mergeGuestCart(userId(request), request.body.items)))

export const getWishlist = catchAsync(async (request, response) => sendSuccess(response, await service.listWishlist(userId(request))))
export const addWishlist = catchAsync(async (request, response) => sendSuccess(response, await service.addWishlist(userId(request), Number(request.params.productId)), 201))
export const removeWishlist = catchAsync(async (request, response) => sendSuccess(response, await service.removeWishlist(userId(request), Number(request.params.productId))))

export const getCompare = catchAsync(async (request, response) => sendSuccess(response, await service.listCompare(userId(request))))
export const addCompare = catchAsync(async (request, response) => sendSuccess(response, await service.addCompare(userId(request), Number(request.params.productId)), 201))
export const removeCompare = catchAsync(async (request, response) => sendSuccess(response, await service.removeCompare(userId(request), Number(request.params.productId))))
