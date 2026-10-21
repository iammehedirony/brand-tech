import { sendError } from '../utils/response.js'
import { logger } from '../utils/logger.js'

export function notFoundHandler(request, response) {
  return sendError(
    response,
    `Route not found: ${request.method} ${request.originalUrl}`,
    404,
  )
}

export function errorHandler(error, _request, response, _next) {
  const statusCode =
    error.statusCode ||
    (error.type === 'entity.parse.failed' ||
    error.code === 'LIMIT_FILE_SIZE' ||
    error.name === 'MulterError'
      ? 400
      : error.code === 'P2002'
        ? 409
        : 500)
  const message =
    error.code === 'LIMIT_FILE_SIZE'
      ? 'Image file size must not exceed 5 MB.'
      : error.name === 'MulterError'
        ? error.message
        : error.code === 'P2002'
      ? 'A record with that unique value already exists.'
      : statusCode >= 500
        ? 'Internal server error.'
        : error.message

  logger.error(error.message, {
    name: error.name,
    statusCode,
    stack: error.stack,
  })

  const details = statusCode < 500 ? error.details : undefined

  return sendError(response, message, statusCode, details)
}
