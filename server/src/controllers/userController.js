import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'
import { publicAddress, publicUser } from '../utils/serializers.js'

export const getProfile = catchAsync(async (request, response) =>
  sendSuccess(response, { user: publicUser(request.user) }),
)

export const updateProfile = catchAsync(async (request, response) => {
  const user = await prisma.user.update({
    where: { id: request.user.id },
    data: request.body,
  })
  return sendSuccess(response, { user: publicUser(user) })
})

export const listAddresses = catchAsync(async (request, response) => {
  const addresses = await prisma.address.findMany({
    where: { userId: request.user.id },
    orderBy: { createdAt: 'desc' },
  })
  return sendSuccess(response, { addresses: addresses.map(publicAddress) })
})

export const createAddress = catchAsync(async (request, response) => {
  const address = await prisma.address.create({
    data: { ...request.body, userId: request.user.id },
  })
  return sendSuccess(response, { address: publicAddress(address) }, 201)
})

export const updateAddress = catchAsync(async (request, response) => {
  const existing = await prisma.address.findFirst({
    where: { id: request.params.id, userId: request.user.id },
  })
  if (!existing) throw new AppError('Address not found.', 404)
  const address = await prisma.address.update({
    where: { id: existing.id },
    data: request.body,
  })
  return sendSuccess(response, { address: publicAddress(address) })
})

export const deleteAddress = catchAsync(async (request, response) => {
  const result = await prisma.address.deleteMany({
    where: { id: request.params.id, userId: request.user.id },
  })
  if (!result.count) throw new AppError('Address not found.', 404)
  return sendSuccess(response, { message: 'Address deleted successfully.' })
})
