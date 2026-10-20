export function notFoundHandler(request, response) {
  response.status(404).json({
    success: false,
    message: `Route not found: ${request.method} ${request.originalUrl}`,
  })
}

export function errorHandler(error, _request, response, _next) {
  console.error(error)

  response.status(error.statusCode || 500).json({
    success: false,
    message:
      error.statusCode && error.message
        ? error.message
        : 'Internal server error.',
  })
}
