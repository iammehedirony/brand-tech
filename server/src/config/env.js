import 'dotenv/config'

const port = Number.parseInt(process.env.PORT || '5000', 10)

if (Number.isNaN(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.')
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
})
