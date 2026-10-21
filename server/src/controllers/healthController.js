import prisma from '../lib/prisma.js'
import catchAsync from '../utils/catchAsync.js'
import { sendSuccess } from '../utils/response.js'

async function healthHandler(_request, response) {
  await prisma.$queryRaw`SELECT 1`

  return sendSuccess(response, {
    status: 'ok',
    database: 'ok',
    service: 'brandtech-server',
    timestamp: new Date().toISOString(),
  })
}

export const getHealth = catchAsync(healthHandler)

export const getReadiness = catchAsync(async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`
  return sendSuccess(response, {
    status: 'ready',
    database: 'ok',
    timestamp: new Date().toISOString(),
  })
})
