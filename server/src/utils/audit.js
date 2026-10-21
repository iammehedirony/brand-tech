import prisma from '../lib/prisma.js'
import { logger } from './logger.js'

export async function recordAudit({ userId, action, resource, resourceId, requestId, metadata }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        resource: resource || null,
        resourceId: resourceId ? String(resourceId) : null,
        requestId: requestId || null,
        metadata,
      },
    })
  } catch (error) {
    logger.error('Audit log write failed.', { message: error.message, action, requestId })
  }
}
