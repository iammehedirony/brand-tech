import app from './app.js'
import { env } from './config/env.js'
import prisma, { pool } from './lib/prisma.js'

const server = app.listen(env.port, () => {
  console.log(
    `BrandTech server listening on http://localhost:${env.port} (${env.nodeEnv})`,
  )
})

server.requestTimeout = 30_000
server.headersTimeout = 35_000
server.keepAliveTimeout = 5_000

let shuttingDown = false
function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.log(`${signal} received. Shutting down server...`)

  server.close((error) => {
    if (error) {
      console.error('Failed to shut down cleanly.', error)
      process.exitCode = 1
      return
    }

    Promise.all([prisma.$disconnect(), pool.end()])
      .then(() => process.exit(0))
      .catch((disconnectError) => {
        console.error('Failed to close database connections.', disconnectError)
        process.exitCode = 1
      })
  })
}

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception. Shutting down.', error)
  shutdown('uncaughtException')
})

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection. Shutting down.', error)
  shutdown('unhandledRejection')
})

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
