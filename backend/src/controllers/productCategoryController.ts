import { Response } from 'express'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import type { ZodType } from 'zod'
import {
  createProductCategorySchema,
  productCategoryIdParamSchema,
  updateProductCategorySchema,
} from '../validators/product-category'
import { productCategoryService } from '../services/productCategoryService'

function validate<T>(schema: ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ')
    throw createError(`Validation failed: ${details}`, 400)
  }
  return parsed.data
}

export const productCategoryController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createProductCategorySchema, req.body)
    const category = await productCategoryService.create(input)
    return res.status(201).json({ success: true, data: { category } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const page = Math.max(1, Number(req.query.page ?? 1))
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)))
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const isActive =
      req.query.isActive === 'true'
        ? true
        : req.query.isActive === 'false'
          ? false
          : undefined
    const result = await productCategoryService.list({
      page,
      limit,
      search,
      isActive,
    })
    return res.status(200).json({
      success: true,
      data: {
        items: result.items,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
        },
      },
    })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productCategoryIdParamSchema, req.params)
    const category = await productCategoryService.getById(id)
    return res.status(200).json({ success: true, data: { category } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productCategoryIdParamSchema, req.params)
    const input = validate(updateProductCategorySchema, req.body)
    const category = await productCategoryService.update(id, input)
    return res.status(200).json({ success: true, data: { category } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productCategoryIdParamSchema, req.params)
    const body = req.body as { isActive?: boolean }
    if (body.isActive === undefined) {
      throw createError('isActive is required', 400)
    }
    const category = await productCategoryService.updateStatus(id, body.isActive)
    return res.status(200).json({ success: true, data: { category } })
  },
}
