import morgan from 'morgan'

function write(level, message, metadata) {
  const suffix = metadata ? ` ${JSON.stringify(metadata)}` : ''
  const output = `[${new Date().toISOString()}] ${message}${suffix}`

  if (level === 'error') {
    console.error(output)
  } else {
    console.log(output)
  }
}

export const logger = Object.freeze({
  info(message, metadata) {
    write('info', message, metadata)
  },
  error(message, metadata) {
    write('error', message, metadata)
  },
})

export const requestLogger = morgan('combined', {
  stream: {
    write(message) {
      logger.info(message.trim())
    },
  },
})
