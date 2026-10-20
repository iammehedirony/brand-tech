export class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.details = details
    this.isOperational = statusCode >= 400 && statusCode < 500

    Error.captureStackTrace?.(this, AppError)
  }
}

export default AppError
