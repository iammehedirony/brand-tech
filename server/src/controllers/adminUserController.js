import bcrypt from 'bcrypt'
import prisma from '../lib/prisma.js'
import { env } from '../config/env.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import { getPagination, getPaginationMeta } from '../utils/pagination.js'
import { sendSuccess } from '../utils/response.js'
import { publicUser } from '../utils/serializers.js'

function roleFilter(value) {
  const role = String(value || '').toUpperCase()
  return role === 'CUSTOMER' || role === 'ADMIN' ? { role } : {}
}

export const listUsers = catchAsync(async (request, response) => {
  const pagination = getPagination(request.query)
  const where = roleFilter(request.query.role)
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: pagination.skip,
      take: pagination.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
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

export const createUser = catchAsync(async (request, response) => {
  const { name, email, phone, password, active } = request.body
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds)
  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      passwordHash,
      role: 'CUSTOMER',
      active: active !== false,
    },
  })
  return sendSuccess(response, { user: publicUser(user) }, 201)
})

export const updateUser = catchAsync(async (request, response) => {
  const current = await prisma.user.findUnique({
    where: { id: request.params.id },
  })
  if (!current) throw new AppError('User not found.', 404)
  if (current.role !== 'CUSTOMER') {
    throw new AppError('Only customer accounts can be edited here.', 400)
  }

  const { name, email, phone, password, active } = request.body
  const data = {}
  if (name !== undefined) data.name = name
  if (email !== undefined) data.email = email
  if (phone !== undefined) data.phone = phone || null
  if (active !== undefined) data.active = active
  if (password) {
    data.passwordHash = await bcrypt.hash(password, env.bcryptRounds)
    data.tokenVersion = { increment: 1 }
  }

  const user = await prisma.user.update({
    where: { id: request.params.id },
    data,
  })
  return sendSuccess(response, { user: publicUser(user) })
})

export const deleteUser = catchAsync(async (request, response) => {
  const current = await prisma.user.findUnique({
    where: { id: request.params.id },
    include: { _count: { select: { orders: true } } },
  })
  if (!current) throw new AppError('User not found.', 404)
  if (current.role !== 'CUSTOMER') {
    throw new AppError('Only customer accounts can be deleted here.', 400)
  }
  if (current._count.orders > 0) {
    throw new AppError(
      'This customer has order history. Deactivate the account instead of deleting it.',
      409,
    )
  }
  await prisma.user.delete({ where: { id: current.id } })
  return sendSuccess(response, { message: 'Customer deleted successfully.' })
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
