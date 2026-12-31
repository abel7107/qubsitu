import { Response } from 'express'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import type { ZodType } from 'zod'
import {
  createSupplierSchema,
  listSuppliersQuerySchema,
  supplierIdParamSchema,
  updateSupplierSchema,
  updateSupplierStatusSchema,
} from '../validators/supplier'
import { supplierService } from '../services/supplierService'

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

export const supplierController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createSupplierSchema, req.body)
    const supplier = await supplierService.register(input)
    return res.status(201).json({ success: true, data: { supplier } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listSuppliersQuerySchema, req.query)
    const result = await supplierService.list(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(supplierIdParamSchema, req.params)
    const supplier = await supplierService.getById(id)
    return res.status(200).json({ success: true, data: { supplier } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(supplierIdParamSchema, req.params)
    const input = validate(updateSupplierSchema, req.body)
    const supplier = await supplierService.update(id, input)
    return res.status(200).json({ success: true, data: { supplier } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(supplierIdParamSchema, req.params)
    const input = validate(updateSupplierStatusSchema, req.body)
    const supplier = await supplierService.updateStatus(id, input.status)
    return res.status(200).json({ success: true, data: { supplier } })
  },
}
