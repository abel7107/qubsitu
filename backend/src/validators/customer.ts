import { z } from 'zod'
import { createPartySchema, partyStatusSchema } from './party'

export const customerClassificationSchema = z.enum(['MEMBER', 'NON_MEMBER'])

export const createCustomerSchema = z
  .object({
    partyId: z.string().trim().min(1, 'Party id is required').optional(),
    party: createPartySchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (Boolean(data.partyId) === Boolean(data.party)) {
      ctx.addIssue({
        code: 'custom',
        path: ['partyId'],
        message: 'Provide either partyId or Party details, but not both',
      })
    }
  })

export const updateCustomerSchema = z
  .object({
    status: partyStatusSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one supported Customer field is required',
      })
    }
  })

export const updateCustomerStatusSchema = z.object({
  status: partyStatusSchema,
})

export const listCustomersQuerySchema = z.object({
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
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  status: partyStatusSchema.optional(),
  classification: customerClassificationSchema.optional(),
})

export const customerIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Customer id is required'),
})

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>
export type CustomerStatus = z.infer<typeof partyStatusSchema>
export type CustomerClassification = z.infer<typeof customerClassificationSchema>
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>
