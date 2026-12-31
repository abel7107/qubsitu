import { z } from 'zod'
import { createPartySchema, partyStatusSchema, partyTypeSchema } from './party'

export const createSupplierSchema = z
  .object({
    partyId: z.string().trim().min(1, 'Party id is required').optional(),
    party: createPartySchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Boolean(data.partyId) === Boolean(data.party)) {
      ctx.addIssue({
        code: 'custom',
        path: ['partyId'],
        message: 'Provide either partyId or Party details, but not both',
      })
    }
  })

export const updateSupplierSchema = z
  .object({
    status: partyStatusSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one supported Supplier field is required',
      })
    }
  })

export const updateSupplierStatusSchema = z.object({
  status: partyStatusSchema,
})

export const listSuppliersQuerySchema = z.object({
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
  type: partyTypeSchema.optional(),
})

export const supplierIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Supplier id is required'),
})

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>
export type SupplierStatus = z.infer<typeof partyStatusSchema>
export type ListSuppliersQuery = z.infer<typeof listSuppliersQuerySchema>
