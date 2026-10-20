import app from './app.js'
import { env } from './config/env.js'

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

    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
