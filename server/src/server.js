import app from './app.js'
import { env } from './config/env.js'
import prisma, { pool } from './lib/prisma.js'

const server = app.listen(env.port, () => {
  console.log(
    `BrandTech server listening on http://localhost:${env.port} (${env.nodeEnv})`,
  )
})

function shutdown(signal) {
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

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
