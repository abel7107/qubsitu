import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { customerService } from '../services/customerService'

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

vi.mock('../services/customerService', () => ({
  customerService: {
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
const mockRegister = customerService.register as unknown as MockFn
const mockList = customerService.list as unknown as MockFn
const mockGetById = customerService.getById as unknown as MockFn
const mockUpdate = customerService.update as unknown as MockFn
const mockUpdateStatus = customerService.updateStatus as unknown as MockFn

const customer = {
  id: 'customer_1',
  partyId: 'party_1',
  status: 'ACTIVE',
  classification: 'NON_MEMBER',
  party: {
    id: 'party_1',
    type: 'INDIVIDUAL',
    name: 'Alex Customer',
    phone: '0700000000',
    status: 'ACTIVE',
    member: null,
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

describe('Customer route authorization', () => {
  it.each([
    ['post', '/api/customers', { partyId: 'party_1' }],
    ['get', '/api/customers', undefined],
    ['get', '/api/customers/customer_1', undefined],
    ['patch', '/api/customers/customer_1', { status: 'INACTIVE' }],
    ['patch', '/api/customers/customer_1/status', { status: 'INACTIVE' }],
  ] as const)('rejects unauthenticated access to %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(401)
  })

  it.each([
    ['post', '/api/customers', { partyId: 'party_1' }],
    ['get', '/api/customers', undefined],
    ['get', '/api/customers/customer_1', undefined],
    ['patch', '/api/customers/customer_1', { status: 'INACTIVE' }],
    ['patch', '/api/customers/customer_1/status', { status: 'INACTIVE' }],
  ] as const)('allows only Managers on %s %s', async (method, path, body) => {
    loginAs('SELLER')
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(403)
  })
})

describe('Customer endpoints for Manager', () => {
  beforeEach(() => loginAs('MANAGER'))

  it('registers a Customer and returns its Party and classification', async () => {
    mockRegister.mockResolvedValue(customer)
    const response = await request(app)
      .post('/api/customers')
      .send({ partyId: 'party_1' })

    expect(response.status).toBe(201)
    expect(response.body.data.customer.classification).toBe('NON_MEMBER')
    expect(mockRegister).toHaveBeenCalledWith({ partyId: 'party_1' })
  })

  it('lists Customers with pagination and classification filters', async () => {
    mockList.mockResolvedValue({
      customers: [customer],
      pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
    })
    const response = await request(app).get(
      '/api/customers?page=2&limit=5&search=Alex&status=ACTIVE&classification=MEMBER',
    )

    expect(response.status).toBe(200)
    expect(response.body.data.customers).toHaveLength(1)
    expect(mockList).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      search: 'Alex',
      status: 'ACTIVE',
      classification: 'MEMBER',
    })
  })

  it('supports retrieval, relationship-only update and independent status update', async () => {
    mockGetById.mockResolvedValue(customer)
    mockUpdate.mockResolvedValue({ ...customer, status: 'INACTIVE' })
    mockUpdateStatus.mockResolvedValue({ ...customer, status: 'INACTIVE' })

    expect((await request(app).get('/api/customers/customer_1')).status).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/customers/customer_1')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/customers/customer_1/status')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
  })
})
