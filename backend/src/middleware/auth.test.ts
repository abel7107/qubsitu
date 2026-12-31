import { describe, it, expect, vi, beforeEach } from 'vitest'
import { authenticate, requireRole } from './auth'
import type { AuthenticatedRequest } from './auth'
import { prisma } from '../config/db'

const mockExtractToken = vi.fn()
const mockVerifyAccessToken = vi.fn()

vi.mock('../config/jwt', () => ({
  extractTokenFromHeader: (...args: unknown[]) => mockExtractToken(...args),
  verifyAccessToken: (...args: unknown[]) => mockVerifyAccessToken(...args),
}))

vi.mock('../config/db', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}))

const mockPrismaUserFindUnique = prisma.user.findUnique as unknown as ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.clearAllMocks()
})

function mockReq(authHeader?: string): AuthenticatedRequest {
  return { headers: authHeader ? { authorization: authHeader } : {} } as unknown as AuthenticatedRequest
}

describe('authenticate middleware', () => {
  it('sets req.user and calls next for valid bearer token', async () => {
    mockExtractToken.mockReturnValue('token_123')
    mockVerifyAccessToken.mockReturnValue({
      sub: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employee: { id: 'emp_1', employeeNumber: 'E001', fullName: 'Alice', status: 'ACTIVE' },
    })

    const req = mockReq('Bearer token_123')
    const next = vi.fn()

    await authenticate(req, {} as never, next)

    expect(mockExtractToken).toHaveBeenCalledWith('Bearer token_123')
    expect(mockVerifyAccessToken).toHaveBeenCalledWith('token_123')
    expect(req.user).toEqual({
      userId: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    expect(next).toHaveBeenCalled()
  })

  it('throws 401 when no authorization header', async () => {
    mockExtractToken.mockReturnValue(null)

    const req = mockReq()
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Missing or invalid Authorization header' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when token is invalid', async () => {
    mockExtractToken.mockReturnValue('bad_token')
    mockVerifyAccessToken.mockReturnValue(null)

    const req = mockReq('Bearer bad_token')
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Invalid or expired token' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when user not found', async () => {
    mockExtractToken.mockReturnValue('token_123')
    mockVerifyAccessToken.mockReturnValue({
      sub: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    mockPrismaUserFindUnique.mockResolvedValue(null)

    const req = mockReq('Bearer token_123')
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'User not found' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when account is inactive', async () => {
    mockExtractToken.mockReturnValue('token_123')
    mockVerifyAccessToken.mockReturnValue({
      sub: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      status: 'INACTIVE',
      tokenVersion: 0,
      employee: { id: 'emp_1', employeeNumber: 'E001', fullName: 'Alice', status: 'ACTIVE' },
    })

    const req = mockReq('Bearer token_123')
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Account is inactive' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when employee account is inactive', async () => {
    mockExtractToken.mockReturnValue('token_123')
    mockVerifyAccessToken.mockReturnValue({
      sub: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employee: { id: 'emp_1', employeeNumber: 'E001', fullName: 'Alice', status: 'INACTIVE' },
    })

    const req = mockReq('Bearer token_123')
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Employee account is inactive' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when tokenVersion mismatches', async () => {
    mockExtractToken.mockReturnValue('token_123')
    mockVerifyAccessToken.mockReturnValue({
      sub: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      tokenVersion: 0,
    })
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'MANAGER',
      status: 'ACTIVE',
      tokenVersion: 1,
      employee: { id: 'emp_1', employeeNumber: 'E001', fullName: 'Alice', status: 'ACTIVE' },
    })

    const req = mockReq('Bearer token_123')
    const next = vi.fn()

    await expect(authenticate(req, {} as never, next)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Token has been revoked' })
    )
    expect(next).not.toHaveBeenCalled()
  })
})

describe('requireRole middleware', () => {
  it('calls next when user role is allowed', () => {
    const req = { user: { userId: 'u1', email: 'a@b.c', role: 'MANAGER' } } as unknown as AuthenticatedRequest
    const next = vi.fn()

    requireRole('MANAGER', 'STORE_MANAGER')(req, {} as never, next)

    expect(next).toHaveBeenCalled()
  })

  it('throws 403 when user role is not allowed', () => {
    const req = { user: { userId: 'u1', email: 'a@b.c', role: 'SELLER' } } as unknown as AuthenticatedRequest
    const next = vi.fn()

    expect(() => requireRole('MANAGER')(req, {} as never, next)).toThrow(
      expect.objectContaining({ statusCode: 403, message: 'Insufficient permissions' })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('throws 401 when no user on request', () => {
    const req = {} as unknown as AuthenticatedRequest
    const next = vi.fn()

    expect(() => requireRole('MANAGER')(req, {} as never, next)).toThrow(
      expect.objectContaining({ statusCode: 401, message: 'Unauthenticated' })
    )
    expect(next).not.toHaveBeenCalled()
  })
})
