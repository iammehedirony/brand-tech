import { z } from 'zod'

const items = z.array(z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive().max(100),
})).max(100)

const shippingAddress = z.object({
  label: z.string().trim().min(1).max(50).optional(),
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  division: z.string().trim().min(1).max(100),
  district: z.string().trim().min(1).max(100),
  upazila: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  address: z.string().trim().min(3).max(255),
})

const shipping = z
  .object({
    addressId: z.coerce.number().int().positive().optional(),
    address: shippingAddress.optional(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((value) => Boolean(value.addressId || value.address), {
    message: 'Provide a saved address or delivery address details.',
    path: ['addressId'],
  })

export const checkoutPreviewSchema = z.object({
  items: items.optional(),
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
  paymentStatus: z.enum(['UNPAID', 'AWAITING_VERIFICATION', 'PAID']),
  note: z.string().trim().max(500).optional(),
})
