import { z } from 'zod'

export const commerceProductIdSchema = z.object({
  productId: z.coerce.number().int().positive(),
})

export const cartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive().max(100),
})

export const cartQuantitySchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().nonnegative().max(100),
})

export const guestCartMergeSchema = z.object({
  items: z.array(cartItemSchema).max(100).default([]),
})
