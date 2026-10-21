import { z } from 'zod'

export const feedbackProductIdSchema = z.object({
  productId: z.coerce.number().int().positive(),
})

export const feedbackIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(150).nullable().optional(),
  text: z.string().trim().min(3).max(5000),
})

export const reviewUpdateSchema = reviewCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const reviewStatusSchema = z.object({
  active: z.boolean(),
})

export const questionCreateSchema = z.object({
  question: z.string().trim().min(3).max(2000),
})

export const questionUpdateSchema = z.object({
  answer: z.string().trim().min(1).max(5000).nullable().optional(),
  active: z.boolean().optional(),
}).refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)
