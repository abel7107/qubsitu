import { describe, it, expect, vi, beforeEach } from 'vitest'
import { authService } from './authService'
import { prisma } from '../config/db'
import { signAccessToken } from '../config/jwt'
import { hash, compare } from 'bcryptjs'
import { getEnv } from '../config/env'

vi.mock('../config/db', () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    employee: { findUnique: vi.fn() },
  },
}))
vi.mock('../config/jwt', () => ({
  signAccessToken: vi.fn(),
}))
vi.mock('bcryptjs', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
}))
vi.mock('../config/env', () => ({
  getEnv: vi.fn(() => ({ BCRYPT_SALT_ROUNDS: 10 })),
}))

type MockFn = ReturnType<typeof vi.fn>

const mockPrismaUserFindUnique = prisma.user.findUnique as unknown as MockFn
const mockPrismaUserCreate = prisma.user.create as unknown as MockFn
const mockPrismaUserUpdate = prisma.user.update as unknown as MockFn
const mockPrismaEmployeeFindUnique = prisma.employee.findUnique as unknown as MockFn
const mockSignAccessToken = signAccessToken as unknown as MockFn
const mockHash = hash as unknown as MockFn
const mockCompare = compare as unknown as MockFn
const mockGetEnv = vi.mocked(getEnv)

beforeEach(() => {
  vi.clearAllMocks()
  ;(process.env as Record<string, string>).BCRYPT_SALT_ROUNDS = '10'
  mockHash.mockResolvedValue('hashed_password')
  mockCompare.mockResolvedValue(true)
  mockGetEnv.mockReturnValue({ BCRYPT_SALT_ROUNDS: 10 } as never)
})

describe('authService.register', () => {
  it('creates user and employee, hashes password, signs token', async () => {
    mockPrismaUserFindUnique.mockResolvedValue(null)
    mockPrismaEmployeeFindUnique.mockResolvedValue(null)
    mockPrismaUserCreate.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'SELLER',
      employeeId: 'emp_1',
      tokenVersion: 0,
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })
    mockSignAccessToken.mockReturnValue('token_abc')

    const result = await authService.register({
      employeeNumber: 'E001',
      fullName: 'Alice',
      email: 'alice@example.com',
      password: 'secret1234',
    }, 'SELLER')

    expect(mockHash).toHaveBeenCalledWith('secret1234', 10)
    expect(mockPrismaUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'alice@example.com',
          passwordHash: 'hashed_password',
          role: 'SELLER',
          employee: { create: expect.objectContaining({ employeeNumber: 'E001' }) },
        }),
        include: { employee: true },
      }),
    )
    expect(mockSignAccessToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user_1', email: 'alice@example.com', role: 'SELLER' }),
    )
    expect(result.accessToken).toBe('token_abc')
    expect(result.user).toMatchObject({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'SELLER',
      employeeId: 'emp_1',
      employeeNumber: 'E001',
      fullName: 'Alice',
      tokenVersion: 0,
    })
  })

  it('creates Manager with explicit role', async () => {
    mockPrismaUserFindUnique.mockResolvedValue(null)
    mockPrismaEmployeeFindUnique.mockResolvedValue(null)
    mockPrismaUserCreate.mockResolvedValue({
      id: 'user_2',
      email: 'mgr@example.com',
      role: 'MANAGER',
      employeeId: 'emp_2',
      tokenVersion: 0,
      employee: { employeeNumber: 'E002', fullName: 'Manager' },
    })
    mockSignAccessToken.mockReturnValue('token_mgr')

    const result = await authService.register({
      employeeNumber: 'E002',
      fullName: 'Manager',
      email: 'mgr@example.com',
      password: 'manager1234',
    }, 'MANAGER')

    expect(mockPrismaUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ role: 'MANAGER' }),
      }),
    )
    expect(result.user.role).toBe('MANAGER')
  })

  it('throws 409 when email already registered', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({ id: 'user_1' })

    await expect(
      authService.register({
        employeeNumber: 'E001',
        fullName: 'Alice',
        email: 'alice@example.com',
        password: 'secret1234',
      }, 'SELLER')
    ).rejects.toMatchObject({ statusCode: 409, message: 'Email already registered' })
  })

  it('throws 409 when employee number already registered', async () => {
    mockPrismaUserFindUnique.mockResolvedValue(null)
    mockPrismaEmployeeFindUnique.mockResolvedValue({ id: 'emp_1' })

    await expect(
      authService.register({
        employeeNumber: 'E001',
        fullName: 'Alice',
        email: 'alice@example.com',
        password: 'secret1234',
      }, 'SELLER')
    ).rejects.toMatchObject({ statusCode: 409, message: 'Employee number already registered' })
  })
})

describe('authService.login', () => {
  it('returns token for valid credentials', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      passwordHash: 'hashed',
      role: 'MANAGER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })
    mockSignAccessToken.mockReturnValue('token_xyz')

    const result = await authService.login({
      email: 'alice@example.com',
      password: 'secret1234',
    })

    expect(mockCompare).toHaveBeenCalledWith('secret1234', 'hashed')
    expect(result.accessToken).toBe('token_xyz')
    expect(result.user.role).toBe('MANAGER')
  })

  it('throws 401 for invalid credentials', async () => {
    mockPrismaUserFindUnique.mockResolvedValue(null)

    await expect(
      authService.login({ email: 'nope@example.com', password: 'x' }),
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('throws 401 for inactive account', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      passwordHash: 'hashed',
      role: 'SELLER',
      status: 'INACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })

    await expect(
      authService.login({ email: 'alice@example.com', password: 'secret1234' }),
    ).rejects.toMatchObject({ statusCode: 401, message: 'Account is inactive' })
  })
})

describe('authService.changePassword', () => {
  it('changes password and invalidates tokens when current password is correct', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      passwordHash: 'hashed_old',
      role: 'SELLER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })
    mockCompare.mockResolvedValue(true)
    mockPrismaUserUpdate.mockResolvedValue({ id: 'user_1' })

    await authService.changePassword('user_1', 'oldPassword123', 'newPassword123')

    expect(mockCompare).toHaveBeenCalledWith('oldPassword123', 'hashed_old')
    expect(mockHash).toHaveBeenCalledWith('newPassword123', 10)
    expect(mockPrismaUserUpdate).toHaveBeenCalledWith({
      where: { id: 'user_1' },
      data: { passwordHash: 'hashed_password', tokenVersion: { increment: 1 } },
    })
  })

  it('throws 404 when user not found', async () => {
    mockPrismaUserFindUnique.mockResolvedValue(null)

    await expect(
      authService.changePassword('user_1', 'oldPassword123', 'newPassword123')
    ).rejects.toMatchObject({ statusCode: 404, message: 'User not found' })
  })

  it('throws 401 when current password is incorrect', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      passwordHash: 'hashed_old',
      role: 'SELLER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })
    mockCompare.mockResolvedValue(false)

    await expect(
      authService.changePassword('user_1', 'wrongPassword', 'newPassword123')
    ).rejects.toMatchObject({ statusCode: 401, message: 'Current password is incorrect' })
  })
})

describe('authService.getMe', () => {
  it('returns user when active', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'SELLER',
      status: 'ACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })

    const user = await authService.getMe('user_1')
    expect(user?.id).toBe('user_1')
    expect(user?.email).toBe('alice@example.com')
  })

  it('returns null when inactive or missing', async () => {
    mockPrismaUserFindUnique.mockResolvedValue({
      id: 'user_1',
      email: 'alice@example.com',
      role: 'SELLER',
      status: 'INACTIVE',
      tokenVersion: 0,
      employeeId: 'emp_1',
      employee: { employeeNumber: 'E001', fullName: 'Alice' },
    })

    const user = await authService.getMe('user_1')
    expect(user).toBeNull()
  })
})
