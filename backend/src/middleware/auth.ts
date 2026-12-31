import { NextFunction, Request, Response } from 'express'
import { createError } from './error'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { prisma } from '../config/db'

export interface AuthenticatedRequest extends Request {
  user?: { userId: string; email: string; role: string; tokenVersion: number }
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractTokenFromHeader(req.headers.authorization)
  if (!token) {
    throw createError('Missing or invalid Authorization header', 401)
  }

  const decoded = verifyAccessToken(token)
  if (!decoded) {
    throw createError('Invalid or expired token', 401)
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: { employee: true },
  })

  if (!user) {
    throw createError('User not found', 401)
  }

  if (user.status !== 'ACTIVE') {
    throw createError('Account is inactive', 401)
  }

  if (!user.employee || user.employee.status !== 'ACTIVE') {
    throw createError('Employee account is inactive', 401)
  }

  if (user.tokenVersion !== decoded.tokenVersion) {
    throw createError('Token has been revoked', 401)
  }

  req.user = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
  }

  next()
}

export function requireRole(...allowedRoles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw createError('Unauthenticated', 401)
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw createError('Insufficient permissions', 403)
    }

    next()
  }
}
