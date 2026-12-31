import { z } from 'zod'

const PARTY_TYPES = ['INDIVIDUAL', 'ORGANIZATION'] as const
const PARTY_STATUSES = ['ACTIVE', 'INACTIVE'] as const

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') return undefined
  if (value === null) return undefined
  return value
}

function emptyToNull(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') return null
  return value
}

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().trim().email('Invalid email address').optional(),
)

const optionalContactPerson = z.preprocess(
  emptyToUndefined,
  z.string().trim().min(1, 'Contact person cannot be empty').max(200).optional(),
)

export const partyTypeSchema = z.enum(PARTY_TYPES, {
  message: 'Party type must be INDIVIDUAL or ORGANIZATION',
})

export const partyStatusSchema = z.enum(PARTY_STATUSES, {
  message: 'Party status must be ACTIVE or INACTIVE',
})

export const createPartySchema = z
  .object({
    type: partyTypeSchema,
    name: z.string().trim().min(1, 'Name is required').max(200),
    phone: z.string().trim().min(1, 'Phone is required').max(50),
    email: optionalEmail,
    address: z.string().trim().min(1, 'Address is required').max(500),
    contactPerson: optionalContactPerson,
  })
  .superRefine((data, ctx) => {
    if (data.type === 'INDIVIDUAL' && data.contactPerson !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['contactPerson'],
        message: 'Individual parties must not have a contact person',
      })
    }
  })

export const updatePartySchema = z
  .object({
    type: partyTypeSchema.optional(),
    name: z.string().trim().min(1, 'Name is required').max(200).optional(),
    phone: z.string().trim().min(1, 'Phone is required').max(50).optional(),
    email: z.preprocess(
      emptyToNull,
      z.union([z.string().trim().email('Invalid email address'), z.null()]).optional(),
    ),
    address: z.string().trim().min(1, 'Address is required').max(500).optional(),
    contactPerson: z.preprocess(
      emptyToNull,
      z
        .union([z.string().trim().min(1, 'Contact person cannot be empty').max(200), z.null()])
        .optional(),
    ),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'INDIVIDUAL' && data.contactPerson !== undefined && data.contactPerson !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['contactPerson'],
        message: 'Individual parties must not have a contact person',
      })
    }
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one field is required',
      })
    }
  })

export const updatePartyStatusSchema = z.object({
  status: partyStatusSchema,
})

export const listPartiesQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1, 'Page must be at least 1')
    .max(1000000, 'Page must be at most 1000000')
    .default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit must be at most 100')
    .default(20),
  search: z.preprocess(
    emptyToUndefined,
    z.string().trim().min(1).max(200).optional(),
  ),
  type: partyTypeSchema.optional(),
  status: partyStatusSchema.optional(),
})

export const partyIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Party id is required'),
})

export type PartyType = z.infer<typeof partyTypeSchema>
export type PartyStatus = z.infer<typeof partyStatusSchema>
export type CreatePartyInput = z.infer<typeof createPartySchema>
export type UpdatePartyInput = z.infer<typeof updatePartySchema>
export type UpdatePartyStatusInput = z.infer<typeof updatePartyStatusSchema>
export type ListPartiesQuery = z.infer<typeof listPartiesQuerySchema>
