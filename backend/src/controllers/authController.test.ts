import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Request, Response } from 'express'
import { authController } from './authController'
import type { AuthenticatedRequest } from './authController'

const mockRegister = vi.fn()
const mockLogin = vi.fn()
const mockLogout = vi.fn()
const mockGetMe = vi.fn()
const mockChangePassword = vi.fn()

vi.mock('../services/authService', () => ({
  authService: {
    register: (...args: unknown[]) => mockRegister(...args),
    login: (...args: unknown[]) => mockLogin(...args),
    logout: (...args: unknown[]) => mockLogout(...args),
    getMe: (...args: unknown[]) => mockGetMe(...args),
    changePassword: (...args: unknown[]) => mockChangePassword(...args),
    getAuthenticatedUser: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

function mockRes() {
  const json = vi.fn()
  const status = vi.fn(() => ({ json }))
  const res = { status, json } as unknown as Response
  return { res, status, json }
}

function managerReq(body: unknown): AuthenticatedRequest {
  return {
    user: { userId: 'mgr_1', email: 'mgr@example.com', role: 'MANAGER', tokenVersion: 0 },
    body,
  } as unknown as AuthenticatedRequest
}

function unauthenticatedReq(body: unknown): AuthenticatedRequest {
  return { body } as unknown as AuthenticatedRequest
}

function sellerReq(body: unknown): AuthenticatedRequest {
  return {
    user: { userId: 'usr_1', email: 'seller@example.com', role: 'SELLER', tokenVersion: 0 },
    body,
  } as unknown as AuthenticatedRequest
}

describe('authController.register', () => {
  it('returns 201 with registered user when authenticated as Manager', async () => {
    mockRegister.mockResolvedValue({
      accessToken: 'tok',
      user: { id: 'u1', email: 'alice@example.com', role: 'SELLER', employeeNumber: 'E1', fullName: 'Alice' },
    })

    const req = managerReq({
      employeeNumber: 'E1',
      fullName: 'Alice',
      email: 'alice@example.com',
      password: 'secret1234',
    })
    const { res, status, json } = mockRes()

    await authController.register(req, res)

    expect(status).toHaveBeenCalledWith(201)
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: expect.objectContaining({ accessToken: 'tok' }) }),
    )
    expect(mockRegister).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'alice@example.com' }),
      'SELLER'
    )
  })

  it('rejects registration when not authenticated', async () => {
    const req = unauthenticatedReq({
      employeeNumber: 'E1',
      fullName: 'Alice',
      email: 'alice@example.com',
      password: 'secret1234',
    })
    const { json } = mockRes()

    await expect(authController.register(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 403 })
    )
  })

  it('rejects registration when user is not a Manager', async () => {
    const req = sellerReq({
      employeeNumber: 'E1',
      fullName: 'Alice',
      email: 'alice@example.com',
      password: 'secret1234',
    })
    const { json } = mockRes()

    await expect(authController.register(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 403 })
    )
  })
})

describe('authController.login', () => {
  it('returns 200 with token', async () => {
    mockLogin.mockResolvedValue({
      accessToken: 'tok',
      user: { id: 'u1', email: 'alice@example.com', role: 'SELLER' },
    })

    const req = { body: { email: 'alice@example.com', password: 'secret1234' } } as unknown as Request
    const { res, status } = mockRes()

    await authController.login(req, res)

    expect(status).toHaveBeenCalledWith(200)
  })
})

describe('authController.me', () => {
  it('returns 200 with user when authenticated', async () => {
    mockGetMe.mockResolvedValue({ id: 'u1', email: 'alice@example.com', role: 'SELLER', employeeNumber: 'E1', fullName: 'Alice' })

    const req = { user: { userId: 'u1', email: 'alice@example.com', role: 'SELLER' } } as unknown as AuthenticatedRequest
    const { res, status, json } = mockRes()

    await authController.me(req, res)

    expect(status).toHaveBeenCalledWith(200)
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, data: expect.objectContaining({ user: expect.objectContaining({ id: 'u1' }) }) }),
    )
  })

  it('throws 401 when not authenticated', async () => {
    const req = {} as unknown as AuthenticatedRequest
    const { json } = mockRes()

    await expect(authController.me(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401 })
    )
  })
})

describe('authController.changePassword', () => {
  it('returns 200 when password is changed', async () => {
    mockChangePassword.mockResolvedValue(undefined)

    const req = managerReq({
      currentPassword: 'oldPassword123',
      newPassword: 'newPassword123',
    })
    const { res, status, json } = mockRes()

    await authController.changePassword(req, res)

    expect(status).toHaveBeenCalledWith(200)
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ success: true, message: 'Password updated' }),
    )
    expect(mockChangePassword).toHaveBeenCalledWith('mgr_1', 'oldPassword123', 'newPassword123')
  })

  it('rejects when not authenticated', async () => {
    const req = unauthenticatedReq({
      currentPassword: 'oldPassword123',
      newPassword: 'newPassword123',
    })
    const { json } = mockRes()

    await expect(authController.changePassword(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 401 })
    )
  })

  it('rejects when current password is missing', async () => {
    const req = managerReq({ newPassword: 'newPassword123' })
    const { json } = mockRes()

    await expect(authController.changePassword(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 400 })
    )
  })

  it('rejects when new password is too short', async () => {
    const req = managerReq({
      currentPassword: 'oldPassword123',
      newPassword: 'short',
    })
    const { json } = mockRes()

    await expect(authController.changePassword(req, json as unknown as Response)).rejects.toThrow(
      expect.objectContaining({ statusCode: 400 })
    )
  })
})
