import { z } from 'zod'

export const productCategoryNameSchema = z.string().trim().min(1).max(100)
export const productCategoryDescriptionSchema = z
  .string()
  .trim()
  .max(2000)
  .optional()

export const createProductCategorySchema = z
  .object({
    name: productCategoryNameSchema,
    description: productCategoryDescriptionSchema,
    isActive: z.boolean().optional(),
  })
  .strict()

export const updateProductCategorySchema = z
  .object({
    name: productCategoryNameSchema.optional(),
    description: z.union([z.string().trim().max(2000), z.null()]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'At least one supported category field is required',
      })
    }
  })

export const productCategoryIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Category id is required'),
})

export type CreateProductCategoryInput = z.infer<typeof createProductCategorySchema>
export type UpdateProductCategoryInput = z.infer<typeof updateProductCategorySchema>
