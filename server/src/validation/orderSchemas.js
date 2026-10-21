import { z } from 'zod'

const items = z.array(z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive().max(100),
})).max(100)

const shipping = z.object({
  addressId: z.coerce.number().int().positive(),
  note: z.string().trim().max(1000).optional(),
})

export const checkoutPreviewSchema = z.object({
  items: items.optional(),
  couponCode: z.string().trim().min(3).max(50).optional(),
  deliveryFee: z.coerce.number().nonnegative().max(100000).default(0),
})

export const orderCreateSchema = checkoutPreviewSchema.extend({
  shipping,
  paymentMethod: z.enum(['COD', 'BKASH']),
  transactionRef: z.string().trim().min(4).max(150).optional(),
}).refine(
  ({ paymentMethod, transactionRef }) => paymentMethod === 'COD' || Boolean(transactionRef),
  { message: 'transactionRef is required for non-COD payments.', path: ['transactionRef'] },
)

export const orderIdSchema = z.object({ id: z.coerce.number().int().positive() })
export const orderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']),
  note: z.string().trim().max(500).optional(),
})
export const paymentStatusSchema = z.object({
  paymentStatus: z.enum(['UNPAID', 'AWAITING_VERIFICATION', 'PAID', 'REFUNDED']),
  note: z.string().trim().max(500).optional(),
})
