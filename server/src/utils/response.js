export function sendSuccess(response, data = null, statusCode = 200, meta) {
  const payload = {
    success: true,
    data,
  }

  if (meta) payload.meta = meta

  return response.status(statusCode).json(payload)
}

export function sendError(
  response,
  message = 'Request failed.',
  statusCode = 500,
  details,
) {
  const payload = {
    success: false,
    error: {
      message,
    },
  }

  if (details !== undefined) payload.error.details = details

  return response.status(statusCode).json(payload)
}
