import { z } from 'zod'

const selections = z.record(
  z.string().regex(/^\d+$/),
  z.coerce.number().int().positive(),
)
const quantities = z.record(
  z.string().regex(/^\d+$/),
  z.coerce.number().int().positive().max(20),
)

export const builderPartTypeSchema = z.object({
  partType: z.string().trim().min(1).max(40),
})

export const builderSelectionSchema = z.object({
  selections,
  quantities: quantities.default({}),
})

export const buildCreateSchema = builderSelectionSchema.extend({
  name: z.string().trim().min(2).max(100),
})

export const buildUpdateSchema = buildCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const buildIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})
