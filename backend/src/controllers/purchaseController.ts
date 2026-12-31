import { Response } from 'express'
import type { ZodType } from 'zod'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import { purchaseService } from '../services/purchaseService'
import {
  createPurchasePaymentSchema,
  createPurchaseReturnSchema,
  createPurchaseSchema,
  listPurchasesQuerySchema,
  purchaseIdParamSchema,
  receivePurchaseSchema,
} from '../validators/purchase'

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

export const purchaseController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createPurchaseSchema, req.body)
    const purchase = await purchaseService.create(input, userId(req))
    return res.status(201).json({ success: true, data: { purchase } })
  },
  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listPurchasesQuerySchema, req.query)
    const result = await purchaseService.list(query)
    return res.status(200).json({ success: true, data: result })
  },
  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const purchase = await purchaseService.getById(id)
    return res.status(200).json({ success: true, data: { purchase } })
  },
  async receive(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const input = validate(receivePurchaseSchema, req.body)
    const purchase = await purchaseService.receive(id, input, userId(req))
    return res.status(200).json({ success: true, data: { purchase } })
  },
  async addPayment(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const input = validate(createPurchasePaymentSchema, req.body)
    const purchase = await purchaseService.addPayment(id, input, userId(req))
    return res.status(201).json({ success: true, data: { purchase } })
  },
  async listPayments(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const purchase = await purchaseService.getById(id)
    return res.status(200).json({
      success: true,
      data: { items: purchase.payments, pagination: { page: 1, limit: purchase.payments.length, total: purchase.payments.length, totalPages: 1 } },
    })
  },
  async createReturn(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const input = validate(createPurchaseReturnSchema, req.body)
    const purchase = await purchaseService.createReturn(id, input, userId(req))
    return res.status(201).json({ success: true, data: { purchase } })
  },
  async listReturns(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(purchaseIdParamSchema, req.params)
    const purchase = await purchaseService.getById(id)
    return res.status(200).json({
      success: true,
      data: { items: purchase.returns, pagination: { page: 1, limit: purchase.returns.length, total: purchase.returns.length, totalPages: 1 } },
    })
  },
}
