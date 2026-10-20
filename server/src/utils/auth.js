import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, type: 'access', version: user.tokenVersion },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: String(user.id), type: 'refresh', version: user.tokenVersion },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn },
  )
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret)
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret)
}
