import { env } from '../config/env.js'

const options = {
  httpOnly: true,
  secure: env.secureCookies,
  sameSite: 'lax',
  path: '/api/v1',
}

export function setAuthCookies(response, { accessToken, refreshToken }) {
  response.cookie('access_token', accessToken, { ...options, maxAge: 15 * 60 * 1000 })
  response.cookie('refresh_token', refreshToken, { ...options, maxAge: 7 * 24 * 60 * 60 * 1000 })
}

export function clearAuthCookies(response) {
  response.clearCookie('access_token', options)
  response.clearCookie('refresh_token', options)
}
