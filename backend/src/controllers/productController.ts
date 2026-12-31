import { Response } from 'express'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import type { ZodType } from 'zod'
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  updateProductSchema,
  updateProductStatusSchema,
} from '../validators/product'
import { productService } from '../services/productService'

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

function userId(req: AuthenticatedRequest): string {
  if (!req.user) throw createError('Unauthenticated', 401)
  return req.user.userId
}

export const productController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createProductSchema, req.body)
    const product = await productService.register(input, userId(req))
    return res.status(201).json({ success: true, data: { product } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listProductsQuerySchema, req.query)
    const result = await productService.list(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productIdParamSchema, req.params)
    const product = await productService.getById(id)
    return res.status(200).json({ success: true, data: { product } })
  },

  async listPrices(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productIdParamSchema, req.params)
    const prices = await productService.listPrices(id)
    return res.status(200).json({ success: true, data: { prices } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productIdParamSchema, req.params)
    const input = validate(updateProductSchema, req.body)
    const product = await productService.update(id, input, userId(req))
    return res.status(200).json({ success: true, data: { product } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(productIdParamSchema, req.params)
    const input = validate(updateProductStatusSchema, req.body)
    const product = await productService.updateStatus(id, input.status)
    return res.status(200).json({ success: true, data: { product } })
  },
}
