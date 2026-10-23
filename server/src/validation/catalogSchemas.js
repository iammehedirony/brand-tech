import { z } from 'zod'

const optionalText = (max) => z.string().trim().max(max).nullable().optional()

const formBoolean = z.preprocess(
  (value) => (typeof value === 'string' ? value === 'true' : value),
  z.boolean(),
)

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
  'KEYBOARD',
  'MOUSE',
  'HEADSET',
  'PERIPHERAL',
  'OTHER',
])

const formJson = (schema) =>
  z.preprocess((value) => {
    if (typeof value !== 'string') return value
    const text = value.trim()
    if (!text) return []
    try {
      return JSON.parse(text)
    } catch {
      return value
    }
  }, schema)

const optionalRelationId = z.preprocess(
  (value) => (value === '' ? null : value),
  z.union([z.coerce.number().int().positive(), z.null()]).optional(),
)

const optionalNumber = z.preprocess(
  (value) => (value === '' ? null : value),
  z.union([z.coerce.number().nonnegative(), z.null()]).optional(),
)

const optionalDateTime = z.preprocess(
  (value) => (value === '' || value === null ? null : value),
  z.union([z.null(), z.coerce.date()]),
).optional()

const flashSaleWindow = (value) =>
  value.flashSale !== true ||
  (value.flashSaleEndsAt !== undefined && value.flashSaleEndsAt !== null)

const flashSaleWindowIssue = {
  message: 'Choose when the flash sale ends.',
  path: ['flashSaleEndsAt'],
}

const productImageSchema = z.object({
  url: z.string().url(),
  altText: optionalText(255),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
})

const specificationItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(500),
})

const specificationGroupSchema = z.object({
  group: z.string().trim().min(1).max(120),
  items: z.array(specificationItemSchema).max(100),
})

const productFields = {
  name: z.string().trim().min(2).max(255),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  code: z.string().trim().min(2).max(100),
  description: optionalText(10000),
  features: optionalText(10000),
  specifications: formJson(z.array(specificationGroupSchema).max(30)).optional(),
  price: z.coerce.number().nonnegative(),
  compareAtPrice: optionalNumber,
  stock: z.coerce.number().int().nonnegative(),
  active: formBoolean,
  flashSale: formBoolean,
  flashSaleEndsAt: optionalDateTime,
  part: productPart,
  warranty: optionalText(255),
  categoryIds: formJson(
    z.array(z.coerce.number().int().positive()).max(50),
  ).optional(),
  primaryCategoryId: optionalRelationId,
  brandId: optionalRelationId,
  images: formJson(z.array(productImageSchema).max(30)),
  existingImages: formJson(z.array(productImageSchema).max(30)).optional(),
  imageOrder: formJson(z.array(z.string().max(2048)).max(30)).optional(),
  tagIds: formJson(z.array(z.coerce.number().int().positive()).max(50)),
}

export const productIdSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const productQuerySchema = z.object({
  category: z.string().trim().min(1).optional(),
  brand: z.string().trim().min(1).optional(),
  part: productPart.optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  stockOnly: formBoolean.optional(),
  search: z.string().trim().min(1).optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'name_asc', 'discount'])
    .default('newest'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
}).refine(
  ({ minPrice, maxPrice }) =>
    minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
  { message: 'minPrice cannot be greater than maxPrice.', path: ['minPrice'] },
)

export const productCreateSchema = z
  .object(productFields)
  .extend({
    stock: productFields.stock.default(0),
    active: productFields.active.default(true),
    flashSale: productFields.flashSale.default(false),
    part: productFields.part.default('OTHER'),
    images: productFields.images.default([]),
    tagIds: productFields.tagIds.default([]),
  })
  .refine((value) => (value.categoryIds?.length || 0) > 0, {
    message: 'At least one category is required.',
    path: ['categoryIds'],
  })
  .refine(flashSaleWindow, flashSaleWindowIssue)

export const productUpdateSchema = z
  .object(productFields)
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    'At least one field is required.',
  )
  .refine(
    (value) =>
      value.categoryIds === undefined || value.categoryIds.length > 0,
    {
      message: 'At least one category is required.',
      path: ['categoryIds'],
    },
  )
  .refine(
    (value) =>
      value.categoryIds === undefined ||
      value.primaryCategoryId === undefined ||
      value.primaryCategoryId === null ||
      value.categoryIds.includes(value.primaryCategoryId),
    {
      message: 'Primary category must be one of the selected categories.',
      path: ['primaryCategoryId'],
    },
  )
  .refine(flashSaleWindow, flashSaleWindowIssue)

export const statusSchema = z.object({ active: formBoolean })

const tagName = z.string().trim().min(1).max(60)

export const tagCreateSchema = z.object({
  name: tagName,
  active: formBoolean.optional().default(true),
})

export const tagUpdateSchema = z
  .object({
    name: tagName.optional(),
    active: formBoolean.optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    'At least one field is required.',
  )

const taxonomyFields = {
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  active: formBoolean,
}

const categoryHierarchyFields = {
  parentId: optionalRelationId,
  sortOrder: z.coerce.number().int().nonnegative(),
}

const categoryCreateSchema = z.object({
  ...taxonomyFields,
  ...categoryHierarchyFields,
  sortOrder: categoryHierarchyFields.sortOrder.default(0),
  description: optionalText(1000),
  active: taxonomyFields.active.default(true),
  brandIds: formJson(
    z.array(z.coerce.number().int().positive()).max(50),
  ).optional(),
})

export const taxonomyCreateSchema = categoryCreateSchema
export const taxonomyUpdateSchema = z.object({
  ...taxonomyFields,
  ...categoryHierarchyFields,
  description: optionalText(1000),
  brandIds: formJson(
    z.array(z.coerce.number().int().positive()).max(50),
  ).optional(),
}).partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)

export const brandCreateSchema = z.object(taxonomyFields).extend({
  active: taxonomyFields.active.default(true),
  categoryIds: formJson(
    z.array(z.coerce.number().int().positive()).max(50),
  ).optional(),
})

export const brandUpdateSchema = z.object({
  ...taxonomyFields,
  categoryIds: formJson(
    z.array(z.coerce.number().int().positive()).max(50),
  ).optional(),
  removeImage: formBoolean.optional(),
}).partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required.',
)
