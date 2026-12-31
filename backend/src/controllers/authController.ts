import { Request, Response } from 'express'
import { prisma } from '../config/db'
import { authService } from '../services/authService'
import { registerSchema, loginSchema } from '../validators/auth'
import { createError } from '../middleware/error'
import type { Role } from '@prisma/client'
import type { ZodType } from 'zod'

export interface AuthenticatedRequest extends Request {
  user?: { userId: string; email: string; role: string; tokenVersion: number }
}

const APPROVED_ROLES: Role[] = ['MANAGER', 'STORE_MANAGER', 'BUYER', 'SELLER', 'CASHIER']

function validateBody<T>(schema: ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError('Validation failed', 400)
  }
  return parsed.data
}

function requireManager(req: AuthenticatedRequest): void {
  if (!req.user || req.user.role !== 'MANAGER') {
    throw createError('Manager authorization required', 403)
  }
}

function validateRole(role: unknown): Role {
  if (typeof role !== 'string' || !APPROVED_ROLES.includes(role as Role)) {
    throw createError(`Invalid role. Allowed roles: ${APPROVED_ROLES.join(', ')}`, 400)
  }
  return role as Role
}

export const authController = {
  async register(req: AuthenticatedRequest, res: Response): Promise<Response> {
    requireManager(req)

    const input = validateBody(registerSchema, req.body)

    const requestedRole = typeof req.body.role === 'string' ? req.body.role : 'SELLER'
    const role = validateRole(requestedRole)

    const result = await authService.register(input, role)

    return res.status(201).json({ success: true, data: result })
  },

  async login(req: Request, res: Response): Promise<Response> {
    const input = validateBody(loginSchema, req.body)
    const result = await authService.login(input)
    return res.status(200).json({ success: true, data: result })
  },

  async logout(req: AuthenticatedRequest, res: Response): Promise<Response> {
    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }
    await authService.logout(req.user.userId)
    return res.status(200).json({ success: true, message: 'Logged out' })
  },

  async me(req: AuthenticatedRequest, res: Response): Promise<Response> {
    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }
    const user = await authService.getMe(req.user.userId)
    if (!user) {
      throw createError('User not found or inactive', 401)
    }
    return res.status(200).json({ success: true, data: { user } })
  },

  async changePassword(req: AuthenticatedRequest, res: Response): Promise<Response> {
    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }

    const body = req.body as { currentPassword?: string; newPassword?: string }

    if (!body.currentPassword || !body.newPassword) {
      throw createError('Current password and new password are required', 400)
    }

    if (body.newPassword.length < 8) {
      throw createError('Password must be at least 8 characters', 400)
    }

    await authService.changePassword(req.user.userId, body.currentPassword, body.newPassword)

    return res.status(200).json({ success: true, message: 'Password updated' })
  },

  async createEmployee(req: AuthenticatedRequest, res: Response): Promise<Response> {
    requireManager(req)

    const input = validateBody(registerSchema, req.body)

    const requestedRole = typeof req.body.role === 'string' ? req.body.role : 'SELLER'
    const role = validateRole(requestedRole)

    const { user } = await authService.register(input, role)

    return res.status(201).json({ success: true, data: { user } })
  },

  async changeEmployeeRole(req: AuthenticatedRequest, res: Response): Promise<Response> {
    requireManager(req)

    const body = req.body as { userId?: string; role?: string }

    if (!body.userId || !body.role) {
      throw createError('userId and role are required', 400)
    }

    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }

    const role = validateRole(body.role)

    if (body.userId === req.user.userId && role !== 'MANAGER') {
      throw createError('Cannot demote yourself from MANAGER', 400)
    }

    await prisma.$transaction(async (tx) => {
      await tx.$queryRawUnsafe(
        'SELECT id FROM "User" WHERE role = \'MANAGER\' AND status = \'ACTIVE\' FOR UPDATE'
      )

      const targetUser = await tx.user.findUnique({ where: { id: body.userId } })
      if (!targetUser) {
        throw createError('User not found', 404)
      }

      if (targetUser.role === 'MANAGER' && role !== 'MANAGER') {
        const activeManagers = await tx.user.count({
          where: { role: 'MANAGER', status: 'ACTIVE' },
        })
        if (activeManagers <= 1) {
          throw createError('Cannot demote the last active Manager', 403)
        }
      }

      await tx.user.update({
        where: { id: body.userId },
        data: { role, tokenVersion: { increment: 1 } },
      })
    })

    return res.status(200).json({ success: true, message: 'Role updated' })
  },

  async deactivateEmployeeAccount(req: AuthenticatedRequest, res: Response): Promise<Response> {
    requireManager(req)

    const body = req.body as { userId?: string }

    if (!body.userId) {
      throw createError('userId is required', 400)
    }

    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }

    if (body.userId === req.user.userId) {
      throw createError('Cannot deactivate your own account', 400)
    }

    await prisma.$transaction(async (tx) => {
      await tx.$queryRawUnsafe(
        'SELECT id FROM "User" WHERE role = \'MANAGER\' AND status = \'ACTIVE\' FOR UPDATE'
      )

      const targetUser = await tx.user.findUnique({ where: { id: body.userId } })
      if (!targetUser) {
        throw createError('User not found', 404)
      }

      if (targetUser.role === 'MANAGER' && targetUser.status === 'ACTIVE') {
        const activeManagers = await tx.user.count({
          where: { role: 'MANAGER', status: 'ACTIVE' },
        })
        if (activeManagers <= 1) {
          throw createError('Cannot deactivate the last active Manager', 403)
        }
      }

      await tx.user.update({
        where: { id: body.userId },
        data: { status: 'INACTIVE', tokenVersion: { increment: 1 } },
      })
    })

    return res.status(200).json({ success: true, message: 'Account deactivated' })
  },

  async activateEmployeeAccount(req: AuthenticatedRequest, res: Response): Promise<Response> {
    requireManager(req)

    const body = req.body as { userId?: string }

    if (!body.userId) {
      throw createError('userId is required', 400)
    }

    const targetUser = await authService.getAuthenticatedUser(body.userId)
    if (!targetUser) {
      throw createError('User not found', 404)
    }

    await authService.activateAccount(body.userId)

    return res.status(200).json({ success: true, message: 'Account activated' })
  },
}
