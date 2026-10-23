import app from './app.js'
import { env } from './config/env.js'
import prisma, { pool } from './lib/prisma.js'
import { logger } from './utils/logger.js'

let server
let flashSaleTimer
let shuttingDown = false

async function expireFlashSales() {
  try {
    const { count } = await prisma.product.updateMany({
      where: { flashSale: true, flashSaleEndsAt: { lte: new Date() } },
      data: { flashSale: false },
    })
    if (count) {
      logger.info(`Moved ${count} product(s) out of the flash sale.`)
    }
  } catch (error) {
    logger.error('Failed to expire flash sale products.', {
      message: error.message,
    })
  }
}

async function connectDatabase() {
  await prisma.$queryRaw`SELECT 1`
  logger.info('Database connected successfully.')
}

async function start() {
  try {
    await connectDatabase()
  } catch (error) {
    logger.error('Failed to connect to the database.', {
      message: error.message,
      stack: error.stack,
    })
    await Promise.allSettled([prisma.$disconnect(), pool.end()])
    process.exit(1)
  }

  server = app.listen(env.port, () => {
    logger.info(
      `BrandTech server listening on http://localhost:${env.port} (${env.nodeEnv})`,
    )
  })

  await expireFlashSales()
  flashSaleTimer = setInterval(expireFlashSales, 60_000)
  flashSaleTimer.unref()
}

function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  logger.info(`${signal} received. Shutting down server...`)
  if (flashSaleTimer) clearInterval(flashSaleTimer)

  if (!server) {
    Promise.allSettled([prisma.$disconnect(), pool.end()])
      .then(() => process.exit(0))
    return
  }

  server.close((error) => {
    if (error) {
      logger.error('Failed to shut down cleanly.', { message: error.message })
      process.exitCode = 1
      return
    }

    Promise.all([prisma.$disconnect(), pool.end()])
      .then(() => process.exit(0))
      .catch((disconnectError) => {
        logger.error('Failed to close database connections.', {
          message: disconnectError.message,
        })
        process.exitCode = 1
      })
  })
}

process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception. Shutting down.', {
    message: error.message,
    stack: error.stack,
  })
  shutdown('uncaughtException')
})

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled rejection. Shutting down.', {
    message: error?.message,
    stack: error?.stack,
  })
  shutdown('unhandledRejection')
})

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

start()
