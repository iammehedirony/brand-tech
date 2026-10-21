import { z } from 'zod'

const date = z.coerce.date()

export const reportQuerySchema = z.object({
  from: date.optional(),
  to: date.optional(),
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
}).refine(
  ({ from, to }) => !from || !to || from <= to,
  { message: 'from cannot be later than to.', path: ['from'] },
)

export const lowStockQuerySchema = z.object({
  threshold: z.coerce.number().int().nonnegative().max(100000).default(5),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
})
