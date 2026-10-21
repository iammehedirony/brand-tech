import AppError from './AppError.js'

function parseSchema(schema, value) {
  if (typeof schema === 'function') return schema(value)
  if (typeof schema?.safeParse === 'function') {
    const result = schema.safeParse(value)
    if (!result.success) {
      throw new AppError('Request validation failed.', 400, result.error)
    }
    return result.data
  }
  if (typeof schema?.parse === 'function') return schema.parse(value)

  throw new TypeError(
    'A validation schema must expose parse, safeParse, or be a function.',
  )
}

export function validateRequest({ body, params, query } = {}) {
  return (request, _response, next) => {
    try {
      if (body) {
        request.body = parseSchema(body, request.body)
        request.validatedBody = request.body
      }
      if (params) {
        request.params = parseSchema(params, request.params)
        request.validatedParams = request.params
      }
      if (query) {
        request.validatedQuery = parseSchema(query, request.query)
      }
      next()
    } catch (error) {
      if (error instanceof AppError) return next(error)

      if (error?.name === 'ZodError') {
        return next(new AppError('Request validation failed.', 400, error.issues))
      }

      return next(new AppError('Request validation failed.', 400, error.message))
    }
  }
}

export default validateRequest
