import bcrypt from 'bcrypt'
import prisma from '../lib/prisma.js'
import { env } from '../config/env.js'
import AppError from '../utils/AppError.js'
import catchAsync from '../utils/catchAsync.js'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/auth.js'
import { sendSuccess } from '../utils/response.js'
import { publicUser } from '../utils/serializers.js'
import { clearAuthCookies, setAuthCookies } from '../utils/authCookies.js'
import { recordAudit } from '../utils/audit.js'

function tokens(user) {
  return { accessToken: signAccessToken(user), refreshToken: signRefreshToken(user) }
}

export const register = catchAsync(async (request, response) => {
  const { name, email, password, phone } = request.body
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds)
  const user = await prisma.user.create({
    data: { name, email, phone, passwordHash },
  })
  const tokenPair = tokens(user)
  setAuthCookies(response, tokenPair)
  await recordAudit({ userId: user.id, action: 'auth.register', resource: 'User', resourceId: user.id, requestId: request.id })
  return sendSuccess(response, { user: publicUser(user), ...tokenPair }, 201)
})

export const login = catchAsync(async (request, response) => {
  const { email, password } = request.body
  const user = await prisma.user.findUnique({ where: { email } })
  const valid = user && user.active && await bcrypt.compare(password, user.passwordHash)
  if (!valid) throw new AppError('Invalid email or password.', 401)
  const tokenPair = tokens(user)
  setAuthCookies(response, tokenPair)
  await recordAudit({ userId: user.id, action: 'auth.login', resource: 'User', resourceId: user.id, requestId: request.id })
  return sendSuccess(response, { user: publicUser(user), ...tokenPair })
})

export const refresh = catchAsync(async (request, response) => {
  let payload
  try {
    payload = verifyRefreshToken(request.body.refreshToken || request.cookies?.refresh_token)
  } catch {
    throw new AppError('Invalid or expired refresh token.', 401)
  }
  if (payload.type !== 'refresh') throw new AppError('Invalid refresh token.', 401)
  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } })
  if (!user || !user.active || user.tokenVersion !== payload.version) {
    throw new AppError('Your session is no longer valid.', 401)
  }
  const tokenPair = tokens(user)
  setAuthCookies(response, tokenPair)
  return sendSuccess(response, tokenPair)
})

export const me = catchAsync(async (request, response) =>
  sendSuccess(response, { user: publicUser(request.user) }),
)

export const logout = catchAsync(async (request, response) => {
  await prisma.user.update({
    where: { id: request.user.id },
    data: { tokenVersion: { increment: 1 } },
  })
  clearAuthCookies(response)
  await recordAudit({ userId: request.user.id, action: 'auth.logout', resource: 'User', resourceId: request.user.id, requestId: request.id })
  return sendSuccess(response, { message: 'Logged out successfully.' })
})

export const changePassword = catchAsync(async (request, response) => {
  const { currentPassword, newPassword } = request.body
  if (!(await bcrypt.compare(currentPassword, request.user.passwordHash))) {
    throw new AppError('Current password is incorrect.', 400)
  }
  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds)
  await prisma.user.update({
    where: { id: request.user.id },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  })
  return sendSuccess(response, { message: 'Password changed. Please sign in again.' })
})
