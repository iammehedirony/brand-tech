import axios from 'axios'

const accessTokenKey = 'brandtech.accessToken'
const refreshTokenKey = 'brandtech.refreshToken'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

let refreshPromise = null

function getStoredToken(key) {
  return window.localStorage.getItem(key)
}

function clearTokens() {
  window.localStorage.removeItem(accessTokenKey)
  window.localStorage.removeItem(refreshTokenKey)
}

function formatApiError(error) {
  const responseError = error.response?.data?.error

  error.apiError = {
    message: responseError?.message || error.message || 'Request failed.',
    details: responseError?.details,
    status: error.response?.status,
  }
  error.message = error.apiError.message

  return error
}

async function refreshAccessToken() {
  const refreshToken = getStoredToken(refreshTokenKey)
  if (!refreshToken) throw new Error('Refresh token is not available.')

  const response = await api.post(
    '/auth/refresh',
    { refreshToken },
    { skipAuth: true },
  )
  const { accessToken: nextAccessToken, refreshToken: nextRefreshToken } =
    response.data.data

  if (!nextAccessToken) throw new Error('Refresh response did not include an access token.')

  window.localStorage.setItem(accessTokenKey, nextAccessToken)
  if (nextRefreshToken) {
    window.localStorage.setItem(refreshTokenKey, nextRefreshToken)
  }

  return nextAccessToken
}

api.interceptors.request.use((config) => {
  if (!config.skipAuth) {
    const accessToken = getStoredToken(accessTokenKey)
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const shouldRefresh =
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      Boolean(getStoredToken(refreshTokenKey))

    if (!shouldRefresh) return Promise.reject(formatApiError(error))

    originalRequest._retry = true
    refreshPromise ||= refreshAccessToken()

    try {
      const accessToken = await refreshPromise
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      clearTokens()
      return Promise.reject(formatApiError(refreshError))
    } finally {
      refreshPromise = null
    }
  },
)
