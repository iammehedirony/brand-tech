import { z } from 'zod'

const discountFields = {
  percentOff: z.coerce.number().min(0).max(100).nullable().optional(),
  amountOff: z.coerce.number().min(0).nullable().optional(),
}

export const offerIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

const offerFields = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).nullable().optional(),
  ...discountFields,
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  active: z.boolean().default(true),
  productIds: z.array(z.coerce.number().int().positive()).max(500).default([]),
  categoryIds: z.array(z.coerce.number().int().positive()).max(100).default([]),
})

const validOffer = (schema) => schema.refine(({ percentOff, amountOff }) => (percentOff ?? amountOff) !== undefined, {
  message: 'Either percentOff or amountOff is required.',
}).refine(({ startsAt, endsAt }) => startsAt < endsAt, {
  message: 'endsAt must be after startsAt.',
})

export const offerCreateSchema = validOffer(offerFields)
export const offerUpdateSchema = offerFields.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

const couponFields = z.object({
  code: z.string().trim().min(3).max(50).transform((value) => value.toUpperCase()),
  ...discountFields,
  minOrderValue: z.coerce.number().nonnegative().default(0),
  maxUses: z.coerce.number().int().positive().nullable().optional(),
  perUserLimit: z.coerce.number().int().positive().nullable().optional(),
  active: z.boolean().default(true),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
})

const validCoupon = (schema) => schema.refine(({ percentOff, amountOff }) => (percentOff ?? amountOff) !== undefined, {
  message: 'Either percentOff or amountOff is required.',
}).refine(({ startsAt, endsAt }) =>
  !startsAt || !endsAt || startsAt < endsAt,
  { message: 'endsAt must be after startsAt.' },
)

export const couponCreateSchema = validCoupon(couponFields)
export const couponUpdateSchema = couponFields.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const pricingPreviewSchema = z.object({
  items: z.array(z.object({
    productId: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().positive().max(100),
  })).max(100).default([]),
  couponCode: z.string().trim().min(3).max(50).optional(),
})

export const couponValidationSchema = z.object({
  code: z.string().trim().min(3).max(50),
  items: pricingPreviewSchema.shape.items,
})
