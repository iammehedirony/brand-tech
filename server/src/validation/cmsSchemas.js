import { z } from 'zod'

const nullableText = (max) => z.string().trim().max(max).nullable().optional()
const formBoolean = z.preprocess(
  (value) => (typeof value === 'string' ? value === 'true' : value),
  z.boolean(),
)

export const cmsIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const pageSlugSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
})

export const bannerCreateSchema = z.object({
  title: z.string().trim().min(2).max(255),
  linkUrl: nullableText(1000),
  active: formBoolean.default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
})

export const bannerUpdateSchema = bannerCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const faqCreateSchema = z.object({
  question: z.string().trim().min(3).max(1000),
  answer: z.string().trim().min(1).max(5000),
  active: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
})

export const faqUpdateSchema = faqCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const settingsSchema = z.record(
  z.string().trim().min(1).max(100),
  z.unknown(),
).refine((value) => Object.keys(value).length > 0, 'At least one setting is required.')
