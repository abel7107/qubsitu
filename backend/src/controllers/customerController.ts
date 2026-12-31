import { Response } from 'express'
import type { AuthenticatedRequest } from '../middleware/auth'
import { createError } from '../middleware/error'
import type { ZodType } from 'zod'
import {
  createCustomerSchema,
  customerIdParamSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
  updateCustomerStatusSchema,
} from '../validators/customer'
import { customerService } from '../services/customerService'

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

export const customerController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createCustomerSchema, req.body)
    const customer = await customerService.register(input)
    return res.status(201).json({ success: true, data: { customer } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listCustomersQuerySchema, req.query)
    const result = await customerService.list(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(customerIdParamSchema, req.params)
    const customer = await customerService.getById(id)
    return res.status(200).json({ success: true, data: { customer } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(customerIdParamSchema, req.params)
    const input = validate(updateCustomerSchema, req.body)
    const customer = await customerService.update(id, input)
    return res.status(200).json({ success: true, data: { customer } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(customerIdParamSchema, req.params)
    const input = validate(updateCustomerStatusSchema, req.body)
    const customer = await customerService.updateStatus(id, input.status)
    return res.status(200).json({ success: true, data: { customer } })
  },
}
