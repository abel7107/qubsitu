import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { supplierService } from '../services/supplierService'

process.env.CORS_ORIGIN = 'http://localhost:5173'

vi.mock('../config/db', () => ({
  prisma: {
    $queryRawUnsafe: vi.fn(),
    user: { findUnique: vi.fn() },
  },
  checkDbHealth: vi.fn().mockResolvedValue(true),
  connectDb: vi.fn(),
  disconnectDb: vi.fn(),
}))

vi.mock('../config/jwt', () => ({
  extractTokenFromHeader: vi.fn(),
  verifyAccessToken: vi.fn(),
  signAccessToken: vi.fn(),
}))

vi.mock('../services/supplierService', () => ({
  supplierService: {
    register: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockUserFindUnique = prisma.user.findUnique as unknown as MockFn
const mockExtract = extractTokenFromHeader as unknown as MockFn
const mockVerify = verifyAccessToken as unknown as MockFn
const mockRegister = supplierService.register as unknown as MockFn
const mockList = supplierService.list as unknown as MockFn
const mockGetById = supplierService.getById as unknown as MockFn
const mockUpdate = supplierService.update as unknown as MockFn
const mockUpdateStatus = supplierService.updateStatus as unknown as MockFn

const supplier = {
  id: 'supplier_1',
  partyId: 'party_1',
  status: 'ACTIVE',
  party: {
    id: 'party_1',
    type: 'INDIVIDUAL',
    name: 'Alex Supplier',
    phone: '0700000000',
    status: 'ACTIVE',
  },
}

function loginAs(role: string) {
  mockExtract.mockReturnValue('valid-token')
  mockVerify.mockReturnValue({
    sub: 'user_1',
    email: 'manager@test.local',
    role,
    tokenVersion: 0,
  })
  mockUserFindUnique.mockResolvedValue({
    id: 'user_1',
    email: 'manager@test.local',
    role,
    status: 'ACTIVE',
    tokenVersion: 0,
    employee: { id: 'employee_1', status: 'ACTIVE' },
  })
}

let app: ReturnType<typeof createApp>

beforeEach(() => {
  vi.clearAllMocks()
  app = createApp()
})

describe('Supplier route authorization', () => {
  it.each([
    ['post', '/api/suppliers', { partyId: 'party_1' }],
    ['get', '/api/suppliers', undefined],
    ['get', '/api/suppliers/supplier_1', undefined],
    ['patch', '/api/suppliers/supplier_1', { status: 'INACTIVE' }],
    ['patch', '/api/suppliers/supplier_1/status', { status: 'INACTIVE' }],
  ] as const)('rejects unauthenticated access to %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(401)
  })

  it.each([
    ['post', '/api/suppliers', { partyId: 'party_1' }],
    ['get', '/api/suppliers', undefined],
    ['get', '/api/suppliers/supplier_1', undefined],
    ['patch', '/api/suppliers/supplier_1', { status: 'INACTIVE' }],
    ['patch', '/api/suppliers/supplier_1/status', { status: 'INACTIVE' }],
  ] as const)('allows only Managers on %s %s', async (method, path, body) => {
    loginAs('SELLER')
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(403)
  })
})

describe('Supplier endpoints for Manager', () => {
  beforeEach(() => loginAs('MANAGER'))

  it('registers a Supplier and returns associated Party identity', async () => {
    mockRegister.mockResolvedValue(supplier)
    const response = await request(app)
      .post('/api/suppliers')
      .send({ partyId: 'party_1' })
    expect(response.status).toBe(201)
    expect(response.body.data.supplier.party.name).toBe('Alex Supplier')
    expect(mockRegister).toHaveBeenCalledWith({ partyId: 'party_1' })
  })

  it('lists Suppliers with filters and pagination metadata', async () => {
    mockList.mockResolvedValue({
      suppliers: [supplier],
      pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
    })
    const response = await request(app).get(
      '/api/suppliers?page=2&limit=5&search=Alex&type=INDIVIDUAL&status=ACTIVE',
    )
    expect(response.status).toBe(200)
    expect(response.body.data.pagination.totalPages).toBe(2)
    expect(mockList).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      search: 'Alex',
      type: 'INDIVIDUAL',
      status: 'ACTIVE',
    })
  })

  it('supports detail, relationship update and status update', async () => {
    mockGetById.mockResolvedValue(supplier)
    mockUpdate.mockResolvedValue({ ...supplier, status: 'INACTIVE' })
    mockUpdateStatus.mockResolvedValue({ ...supplier, status: 'INACTIVE' })
    expect((await request(app).get('/api/suppliers/supplier_1')).status).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/suppliers/supplier_1')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/suppliers/supplier_1/status')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
  })
})
