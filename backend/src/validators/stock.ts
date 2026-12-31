import { z } from 'zod'

export const stockMovementTypeSchema = z.enum([
  'STOCK_IN',
  'STOCK_OUT',
  'ADJUSTMENT_IN',
  'ADJUSTMENT_OUT',
])
export const stockAdjustmentDirectionSchema = z.enum(['INCREASE', 'DECREASE'])
export const stockAdjustmentStatusSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED'])
export const stockStatusSchema = z.enum(['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'])

const quantitySchema = z.coerce.number().finite().positive()
const idempotencyKeySchema = z.string().trim().min(8).max(200)
const optionalSourceReference = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(200).optional(),
)

export const createStockInSchema = z
  .object({
    productId: z.string().trim().min(1),
    quantity: quantitySchema,
    unitCost: z.coerce.number().finite().min(0),
    source: z.string().trim().min(1).max(200),
    sourceReference: optionalSourceReference,
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()

export const createStockOutSchema = z
  .object({
    productId: z.string().trim().min(1),
    quantity: quantitySchema,
    source: z.string().trim().min(1).max(200),
    sourceReference: optionalSourceReference,
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()

export const createStockAdjustmentSchema = z
  .object({
    productId: z.string().trim().min(1),
    direction: stockAdjustmentDirectionSchema,
    quantity: quantitySchema,
    reason: z.string().trim().min(1).max(1000),
    idempotencyKey: idempotencyKeySchema,
  })
  .strict()

export const rejectStockAdjustmentSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
})

export const listStockBalancesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  category: z.enum(['GRAIN', 'SEEDS', 'FERTILIZERS']).optional(),
  stockStatus: stockStatusSchema.optional(),
  productStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
})

export const listStockMovementsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      z.string().trim().min(1).max(200).optional(),
    ),
    productId: z.string().trim().min(1).optional(),
    type: stockMovementTypeSchema.optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
  })
  .superRefine((query, ctx) => {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['fromDate'],
        message: 'fromDate must be on or before toDate',
      })
    }
  })

export const listStockAdjustmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  productId: z.string().trim().min(1).optional(),
  status: stockAdjustmentStatusSchema.optional(),
})

export const stockProductIdParamSchema = z.object({
  productId: z.string().trim().min(1),
})

export const stockMovementIdParamSchema = z.object({
  id: z.string().trim().min(1),
})

export const stockAdjustmentIdParamSchema = z.object({
  id: z.string().trim().min(1),
})

export type CreateStockInInput = z.infer<typeof createStockInSchema>
export type CreateStockOutInput = z.infer<typeof createStockOutSchema>
export type CreateStockAdjustmentInput = z.infer<typeof createStockAdjustmentSchema>
export type RejectStockAdjustmentInput = z.infer<typeof rejectStockAdjustmentSchema>
export type ListStockBalancesQuery = z.infer<typeof listStockBalancesQuerySchema>
export type ListStockMovementsQuery = z.infer<typeof listStockMovementsQuerySchema>
export type ListStockAdjustmentsQuery = z.infer<typeof listStockAdjustmentsQuerySchema>
