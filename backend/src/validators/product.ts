import { z } from 'zod'

export const productCategorySchema = z.enum(['GRAIN', 'SEEDS', 'FERTILIZERS'])
export const productUnitSchema = z.enum(['KG', 'QT', 'BAG'])
export const productStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])

const bagWeightSchema = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.coerce.number().finite().positive().optional(),
)

const updateBagWeightSchema = z.preprocess(
  (value) => (value === '' ? null : value),
  z.union([z.null(), z.coerce.number().finite().positive()]).optional(),
)

export const createProductSchema = z
  .object({
    code: z.string().trim().min(1).max(100),
    name: z.string().trim().min(1).max(200),
    category: productCategorySchema,
    description: z.string().trim().max(2000).optional(),
    unit: productUnitSchema,
    bagWeightKg: bagWeightSchema,
    minimumStock: z.coerce.number().finite().min(0),
    sellingPrice: z.coerce.number().finite().min(0),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.unit === 'BAG' && data.bagWeightKg === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['bagWeightKg'],
        message: 'Bag weight must be a positive number for bag products',
      })
    }
    if (data.unit !== 'BAG' && data.bagWeightKg !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['bagWeightKg'],
        message: 'Bag weight is only valid for bag products',
      })
    }
  })

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    category: productCategorySchema.optional(),
    description: z.union([z.string().trim().max(2000), z.null()]).optional(),
    unit: productUnitSchema.optional(),
    bagWeightKg: updateBagWeightSchema,
    minimumStock: z.coerce.number().finite().min(0).optional(),
    sellingPrice: z.coerce.number().finite().min(0).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one supported Product field is required',
      })
    }
    if (data.unit === 'BAG' && data.bagWeightKg === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['bagWeightKg'],
        message: 'Bag weight must be a positive number for bag products',
      })
    }
    if (data.unit && data.unit !== 'BAG' && typeof data.bagWeightKg === 'number') {
      ctx.addIssue({
        code: 'custom',
        path: ['bagWeightKg'],
        message: 'Bag weight is only valid for bag products',
      })
    }
  })

export const updateProductStatusSchema = z.object({
  status: productStatusSchema,
})

export const listProductsQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000000)
    .default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  category: productCategorySchema.optional(),
  status: productStatusSchema.optional(),
})

export const productIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Product id is required'),
})

export type CreateProductInput = z.infer<typeof createProductSchema>
export type UpdateProductInput = z.infer<typeof updateProductSchema>
export type ProductStatusValue = z.infer<typeof productStatusSchema>
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>
