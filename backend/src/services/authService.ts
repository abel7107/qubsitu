import { compare, hash } from 'bcryptjs'
import { createError } from '../middleware/error'
import { prisma } from '../config/db'
import { signAccessToken } from '../config/jwt'
import { getEnv } from '../config/env'
import type { RegisterInput, LoginInput } from '../validators/auth'
import type { Role } from '@prisma/client'

interface AuthUser {
  id: string
  email: string
  role: string
  tokenVersion: number
  employeeId: string
  employeeNumber: string
  fullName: string
  status: string
}

export interface AuthTokens {
  accessToken: string
  user: AuthUser
}

function getSaltRounds(): number {
  return getEnv().BCRYPT_SALT_ROUNDS
}

function mapToAuthUser(user: {
  id: string
  email: string
  role: string
  status: string
  employeeId: string
  tokenVersion: number
  employee: { employeeNumber: string; fullName: string; status: string }
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion,
    employeeId: user.employeeId,
    employeeNumber: user.employee.employeeNumber,
    fullName: user.employee.fullName,
    status: user.status,
  }
}

export const authService = {
  async register(input: RegisterInput, role: Role = 'SELLER'): Promise<AuthTokens> {
    const existingUser = await prisma.user.findUnique({ where: { email: input.email } })
    if (existingUser) {
      throw createError('Email already registered', 409)
    }

    const existingEmployee = await prisma.employee.findUnique({
      where: { employeeNumber: input.employeeNumber },
    })
    if (existingEmployee) {
      throw createError('Employee number already registered', 409)
    }

    const passwordHash = await hash(input.password, getSaltRounds())

    const created = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        role,
        status: 'ACTIVE',
        tokenVersion: 0,
        employee: {
          create: {
            employeeNumber: input.employeeNumber,
            fullName: input.fullName,
            status: 'ACTIVE',
          },
        },
      },
      include: { employee: true },
    })

    const user = mapToAuthUser(created)
    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    })

    return { accessToken, user }
  },

  async login(input: LoginInput): Promise<AuthTokens> {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { employee: true },
    })

    if (!user) {
      throw createError('Invalid email or password', 401)
    }

    if (user.status !== 'ACTIVE') {
      throw createError('Account is inactive', 401)
    }

    const passwordValid = await compare(input.password, user.passwordHash)
    if (!passwordValid) {
      throw createError('Invalid email or password', 401)
    }

    const authUser = mapToAuthUser(user)
    const accessToken = signAccessToken({
      userId: authUser.id,
      email: authUser.email,
      role: authUser.role,
      tokenVersion: user.tokenVersion,
    })

    return { accessToken, user: authUser }
  },

  async logout(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    })
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { id: userId } })

    if (!user) {
      throw createError('User not found', 404)
    }

    const passwordValid = await compare(currentPassword, user.passwordHash)
    if (!passwordValid) {
      throw createError('Current password is incorrect', 401)
    }

    const passwordHash = await hash(newPassword, getSaltRounds())
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    })
  },

  async deactivateAccount(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'INACTIVE', tokenVersion: { increment: 1 } },
    })
  },

  async activateAccount(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { status: 'ACTIVE', tokenVersion: { increment: 1 } },
    })
  },

  async changeRole(userId: string, role: Role): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { role, tokenVersion: { increment: 1 } },
    })
  },

  async getMe(userId: string): Promise<AuthUser | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { employee: true },
    })

    if (!user || user.status !== 'ACTIVE') {
      return null
    }

    return mapToAuthUser(user)
  },

  async getAuthenticatedUser(userId: string): Promise<{
    id: string
    email: string
    role: string
    tokenVersion: number
    status: string
    employeeId: string
    employeeNumber: string
    fullName: string
    employeeStatus: string
  } | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { employee: true },
    })

    if (!user || !user.employee) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
      status: user.status,
      employeeId: user.employeeId,
      employeeNumber: user.employee.employeeNumber,
      fullName: user.employee.fullName,
      employeeStatus: user.employee.status,
    }
  },
}

export type { AuthUser }
