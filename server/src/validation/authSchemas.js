import { z } from 'zod'

const email = z.string().trim().toLowerCase().email()
const password = z.string().min(8).max(128)

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  password,
  phone: z.string().trim().max(30).optional(),
})

export const loginSchema = z.object({ email, password: z.string().min(1) })
export const refreshSchema = z.object({ refreshToken: z.string().min(1) })
export const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: password,
})

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field is required.')

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  address: z.string().trim().min(3).max(255),
  area: z.string().trim().max(100).optional(),
  upazila: z.string().trim().max(100).optional(),
  district: z.string().trim().min(1).max(100),
  division: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(30).optional(),
})

export const addressIdSchema = z.object({ id: z.coerce.number().int().positive() })
export const userIdSchema = z.object({ id: z.coerce.number().int().positive() })
export const activeSchema = z.object({ active: z.boolean() })

export const adminCustomerCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  phone: z.string().trim().max(30).nullable().optional(),
  password,
  active: z.boolean().optional(),
})

export const adminCustomerUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: email.optional(),
    phone: z.string().trim().max(30).nullable().optional(),
    password: password.optional(),
    active: z.boolean().optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    'At least one field is required.',
  )
