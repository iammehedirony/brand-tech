import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { getPagination, getPaginationMeta } from '../utils/pagination.js'
import { sendSuccess } from '../utils/response.js'
import { publicUser } from '../utils/serializers.js'

export const listUsers = catchAsync(async (request, response) => {
  const pagination = getPagination(request.query)
  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({ skip: pagination.skip, take: pagination.limit, orderBy: { createdAt: 'desc' } }),
    prisma.user.count(),
  ])
  return sendSuccess(
    response,
    { users: users.map(publicUser) },
    200,
    getPaginationMeta({ ...pagination, total }),
  )
})

export const getUser = catchAsync(async (request, response) => {
  const user = await prisma.user.findUnique({ where: { id: request.params.id } })
  if (!user) throw new AppError('User not found.', 404)
  return sendSuccess(response, { user: publicUser(user) })
})

export const updateUserStatus = catchAsync(async (request, response) => {
  if (request.params.id === String(request.user.id)) {
    throw new AppError('You cannot deactivate your own account.', 400)
  }
  const user = await prisma.user.update({
    where: { id: request.params.id },
    data: { active: request.body.active, tokenVersion: { increment: 1 } },
  })
  return sendSuccess(response, { user: publicUser(user) })
})
