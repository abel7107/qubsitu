import { Response } from 'express'
import { partyService } from '../services/partyService'
import { createError } from '../middleware/error'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { ZodType } from 'zod'
import {
  createPartySchema,
  updatePartySchema,
  updatePartyStatusSchema,
  listPartiesQuerySchema,
  partyIdParamSchema,
} from '../validators/party'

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

export const partyController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createPartySchema, req.body)
    const party = await partyService.create(input)
    return res.status(201).json({ success: true, data: { party } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listPartiesQuerySchema, req.query)
    const result = await partyService.list(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(partyIdParamSchema, req.params)
    const party = await partyService.getById(id)
    return res.status(200).json({ success: true, data: { party } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(partyIdParamSchema, req.params)
    const input = validate(updatePartySchema, req.body)
    const party = await partyService.update(id, input)
    return res.status(200).json({ success: true, data: { party } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(partyIdParamSchema, req.params)
    const input = validate(updatePartyStatusSchema, req.body)
    const party = await partyService.updateStatus(id, input.status)
    return res.status(200).json({ success: true, data: { party } })
  },
}
