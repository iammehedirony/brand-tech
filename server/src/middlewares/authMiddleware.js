import prisma from '../lib/prisma.js'
import AppError from '../utils/AppError.js'
import { verifyAccessToken } from '../utils/auth.js'

export async function authenticate(request, _response, next) {
  try {
    const header = request.headers.authorization
    const token = header?.startsWith('Bearer ')
      ? header.slice(7)
      : request.cookies?.access_token
    if (!token) {
      throw new AppError('Authentication required.', 401)
    }

    const payload = verifyAccessToken(token)
    if (payload.type !== 'access') throw new AppError('Invalid access token.', 401)

    const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } })
    if (!user || !user.active || user.tokenVersion !== payload.version) {
      throw new AppError('Your session is no longer valid.', 401)
    }

    request.user = user
    next()
  } catch (error) {
    if (error instanceof AppError) return next(error)
    return next(new AppError('Invalid or expired access token.', 401))
  }
}

export async function optionalAuthenticate(request, _response, next) {
  if (!request.headers.authorization) return next()
  return authenticate(request, _response, next)
}

export function requireRole(...roles) {
  return (request, _response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403))
    }
    next()
  }
}
