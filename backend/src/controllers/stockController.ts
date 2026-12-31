import { Response } from 'express'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import type { ZodType } from 'zod'
import {
  createStockAdjustmentSchema,
  createStockInSchema,
  createStockOutSchema,
  listStockAdjustmentsQuerySchema,
  listStockBalancesQuerySchema,
  listStockMovementsQuerySchema,
  stockAdjustmentIdParamSchema,
  stockMovementIdParamSchema,
  stockProductIdParamSchema,
  rejectStockAdjustmentSchema,
} from '../validators/stock'
import { stockService } from '../services/stockService'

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

export const stockController = {
  async listBalances(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listStockBalancesQuerySchema, req.query)
    const result = await stockService.listBalances(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getBalance(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { productId } = validate(stockProductIdParamSchema, req.params)
    const balance = await stockService.getBalance(productId)
    return res.status(200).json({ success: true, data: { balance } })
  },

  async stockIn(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createStockInSchema, req.body)
    const result = await stockService.stockIn(input, userId(req))
    return res.status(201).json({ success: true, data: result })
  },

  async stockOut(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createStockOutSchema, req.body)
    const result = await stockService.stockOut(input, userId(req))
    return res.status(201).json({ success: true, data: result })
  },

  async listMovements(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listStockMovementsQuerySchema, req.query)
    const result = await stockService.listMovements(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getMovement(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(stockMovementIdParamSchema, req.params)
    const movement = await stockService.getMovement(id)
    return res.status(200).json({ success: true, data: { movement } })
  },

  async listAdjustments(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listStockAdjustmentsQuerySchema, req.query)
    const result = await stockService.listAdjustments(query)
    return res.status(200).json({ success: true, data: result })
  },

  async createAdjustment(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createStockAdjustmentSchema, req.body)
    const adjustment = await stockService.createAdjustment(input, userId(req))
    return res.status(201).json({ success: true, data: { adjustment } })
  },

  async approveAdjustment(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(stockAdjustmentIdParamSchema, req.params)
    const result = await stockService.approveAdjustment(id, userId(req))
    return res.status(200).json({ success: true, data: result })
  },

  async rejectAdjustment(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(stockAdjustmentIdParamSchema, req.params)
    const input = validate(rejectStockAdjustmentSchema, req.body)
    const adjustment = await stockService.rejectAdjustment(id, input, userId(req))
    return res.status(200).json({ success: true, data: { adjustment } })
  },
}
