import { z } from 'zod'

const productPart = z.enum([
  'CPU',
  'COOLER',
  'MOTHERBOARD',
  'MEMORY',
  'STORAGE',
  'GPU',
  'PSU',
  'CASE',
  'MONITOR',
  'PERIPHERAL',
  'OTHER',
])

const optionalText = (max) => z.string().trim().max(max).nullable().optional()

export const productIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const productQuerySchema = z.object({
  category: z.string().trim().min(1).optional(),
  brand: z.string().trim().min(1).optional(),
  part: productPart.optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  search: z.string().trim().min(1).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
}).refine(
  ({ minPrice, maxPrice }) =>
    minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
  { message: 'minPrice cannot be greater than maxPrice.', path: ['minPrice'] },
)

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(255),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  code: z.string().trim().min(2).max(100),
  description: optionalText(10000),
  features: optionalText(10000),
  price: z.coerce.number().nonnegative(),
  compareAtPrice: z.coerce.number().nonnegative().nullable().optional(),
  stock: z.coerce.number().int().nonnegative().default(0),
  active: z.boolean().default(true),
  part: productPart.default('OTHER'),
  specifications: z.record(z.string(), z.unknown()).nullable().optional(),
  warranty: optionalText(255),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  brandId: z.coerce.number().int().positive().nullable().optional(),
  images: z.array(z.object({
    url: z.string().url(),
    altText: optionalText(255),
    sortOrder: z.coerce.number().int().nonnegative().default(0),
  })).max(30).default([]),
  tagIds: z.array(z.coerce.number().int().positive()).max(50).default([]),
})

export const productUpdateSchema = productCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const statusSchema = z.object({ active: z.boolean() })

export const taxonomyCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: optionalText(1000),
  active: z.boolean().default(true),
})

export const taxonomyUpdateSchema = taxonomyCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)
