import { Response } from 'express'
import { memberService } from '../services/memberService'
import { createError } from '../middleware/error'
import type { AuthenticatedRequest } from '../middleware/auth'
import type { ZodType } from 'zod'
import {
  createMemberSchema,
  listMembersQuerySchema,
  memberIdParamSchema,
  updateMemberSchema,
  updateMemberStatusSchema,
} from '../validators/member'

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

export const memberController = {
  async create(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const input = validate(createMemberSchema, req.body)
    const member = await memberService.register(input)
    return res.status(201).json({ success: true, data: { member } })
  },

  async list(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const query = validate(listMembersQuerySchema, req.query)
    const result = await memberService.list(query)
    return res.status(200).json({ success: true, data: result })
  },

  async getById(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(memberIdParamSchema, req.params)
    const member = await memberService.getById(id)
    return res.status(200).json({ success: true, data: { member } })
  },

  async update(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(memberIdParamSchema, req.params)
    const input = validate(updateMemberSchema, req.body)
    const member = await memberService.update(id, input)
    return res.status(200).json({ success: true, data: { member } })
  },

  async updateStatus(req: AuthenticatedRequest, res: Response): Promise<Response> {
    const { id } = validate(memberIdParamSchema, req.params)
    const input = validate(updateMemberStatusSchema, req.body)
    const member = await memberService.updateStatus(id, input.status)
    return res.status(200).json({ success: true, data: { member } })
  },
}
