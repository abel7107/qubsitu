import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { stockService } from '../services/stockService'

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

vi.mock('../services/stockService', () => ({
  stockService: {
    listBalances: vi.fn(),
    getBalance: vi.fn(),
    stockIn: vi.fn(),
    stockOut: vi.fn(),
    listMovements: vi.fn(),
    getMovement: vi.fn(),
    listAdjustments: vi.fn(),
    createAdjustment: vi.fn(),
    approveAdjustment: vi.fn(),
    rejectAdjustment: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockUserFindUnique = prisma.user.findUnique as unknown as MockFn
const mockExtract = extractTokenFromHeader as unknown as MockFn
const mockVerify = verifyAccessToken as unknown as MockFn
const mockListBalances = stockService.listBalances as unknown as MockFn
const mockGetBalance = stockService.getBalance as unknown as MockFn
const mockStockIn = stockService.stockIn as unknown as MockFn
const mockStockOut = stockService.stockOut as unknown as MockFn
const mockListMovements = stockService.listMovements as unknown as MockFn
const mockGetMovement = stockService.getMovement as unknown as MockFn
const mockListAdjustments = stockService.listAdjustments as unknown as MockFn
const mockCreateAdjustment = stockService.createAdjustment as unknown as MockFn
const mockApproveAdjustment = stockService.approveAdjustment as unknown as MockFn
const mockRejectAdjustment = stockService.rejectAdjustment as unknown as MockFn

function loginAs(role: string) {
  mockExtract.mockReturnValue('valid-token')
  mockVerify.mockReturnValue({
    sub: 'user_1',
    email: 'user@test.local',
    role,
    tokenVersion: 0,
  })
  mockUserFindUnique.mockResolvedValue({
    id: 'user_1',
    email: 'user@test.local',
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

describe('Stock route authorization', () => {
  it.each([
    ['get', '/api/stock/balances', undefined],
    ['get', '/api/stock/balances/product_1', undefined],
    ['post', '/api/stock/in', { productId: 'p1', quantity: 1, unitCost: 2, source: 'Opening', idempotencyKey: 'key-12345678' }],
    ['post', '/api/stock/out', { productId: 'p1', quantity: 1, source: 'Use', idempotencyKey: 'key-12345678' }],
    ['get', '/api/stock/movements', undefined],
    ['get', '/api/stock/movements/m1', undefined],
    ['get', '/api/stock/adjustments', undefined],
    ['post', '/api/stock/adjustments', { productId: 'p1', direction: 'INCREASE', quantity: 1, reason: 'Found', idempotencyKey: 'key-12345678' }],
    ['patch', '/api/stock/adjustments/a1/approve', undefined],
    ['patch', '/api/stock/adjustments/a1/reject', { reason: 'Rejected' }],
  ] as const)('rejects unauthenticated %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(401)
  })

  it.each(['SELLER', 'BUYER', 'CASHIER'])(
    'rejects %s from Stock In/Out',
    async (role) => {
      loginAs(role)
      const inResponse = await request(app).post('/api/stock/in').send({
        productId: 'p1',
        quantity: 1,
        unitCost: 2,
        source: 'Opening',
        idempotencyKey: 'key-12345678',
      })
      const outResponse = await request(app).post('/api/stock/out').send({
        productId: 'p1',
        quantity: 1,
        source: 'Issue',
        idempotencyKey: 'key-12345678',
      })
      expect(inResponse.status).toBe(403)
      expect(outResponse.status).toBe(403)
    },
  )

  it('restricts adjustment requests to Store Managers and decisions to Managers', async () => {
    loginAs('MANAGER')
    const managerRequest = await request(app).post('/api/stock/adjustments').send({
      productId: 'p1',
      direction: 'DECREASE',
      quantity: 1,
      reason: 'Count correction',
      idempotencyKey: 'adjustment-key-1234',
    })
    expect(managerRequest.status).toBe(403)

    loginAs('STORE_MANAGER')
    const storeManagerApproval = await request(app).patch(
      '/api/stock/adjustments/a1/approve',
    )
    expect(storeManagerApproval.status).toBe(403)
  })
})

describe('Stock endpoints', () => {
  it('allows Manager and Store Manager Stock In/Out with authenticated user id', async () => {
    for (const role of ['MANAGER', 'STORE_MANAGER']) {
      loginAs(role)
      mockStockIn.mockResolvedValue({ movement: { id: 'm1' }, balance: { quantity: '1' } })
      mockStockOut.mockResolvedValue({ movement: { id: 'm2' }, balance: { quantity: '0' } })
      const stockInResponse = await request(app).post('/api/stock/in').send({
        productId: 'p1',
        quantity: 1,
        unitCost: 2,
        source: 'Opening',
        idempotencyKey: 'key-12345678',
      })
      const stockOutResponse = await request(app).post('/api/stock/out').send({
        productId: 'p1',
        quantity: 1,
        source: 'Issue',
        idempotencyKey: 'key-12345678',
      })
      expect(stockInResponse.status).toBe(201)
      expect(stockOutResponse.status).toBe(201)
    }
    expect(mockStockIn).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 'p1' }),
      'user_1',
    )
  })

  it('returns balances, movements and adjustments with pagination filters', async () => {
    loginAs('MANAGER')
    mockListBalances.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
    })
    mockListMovements.mockResolvedValue({
      items: [],
      pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
    })
    mockListAdjustments.mockResolvedValue({
      items: [],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
    const balances = await request(app).get(
      '/api/stock/balances?page=1&limit=10&stockStatus=LOW_STOCK',
    )
    const movements = await request(app).get(
      '/api/stock/movements?page=2&limit=5&type=STOCK_OUT&fromDate=2026-01-01&toDate=2026-01-31',
    )
    const adjustments = await request(app).get(
      '/api/stock/adjustments?status=PENDING&limit=20',
    )
    expect(balances.status).toBe(200)
    expect(movements.body.data.pagination.totalPages).toBe(2)
    expect(adjustments.status).toBe(200)
    expect(mockListMovements).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'STOCK_OUT',
        page: 2,
        limit: 5,
      }),
    )
  })

  it('returns a Product balance and movement details', async () => {
    loginAs('MANAGER')
    mockGetBalance.mockResolvedValue({ productId: 'p1', quantity: '2' })
    mockGetMovement.mockResolvedValue({ id: 'm1', reference: 'SI-1' })
    const balance = await request(app).get('/api/stock/balances/p1')
    const movement = await request(app).get('/api/stock/movements/m1')
    expect(balance.body.data.balance.productId).toBe('p1')
    expect(movement.body.data.movement.reference).toBe('SI-1')
  })

  it('records adjustment requests and exposes Manager decision endpoints', async () => {
    loginAs('STORE_MANAGER')
    mockCreateAdjustment.mockResolvedValue({ id: 'a1', status: 'PENDING' })
    const created = await request(app).post('/api/stock/adjustments').send({
      productId: 'p1',
      direction: 'DECREASE',
      quantity: 1,
      reason: 'Count correction',
      idempotencyKey: 'adjustment-key-1234',
    })
    expect(created.status).toBe(201)
    expect(mockCreateAdjustment).toHaveBeenCalledWith(
      expect.objectContaining({ direction: 'DECREASE' }),
      'user_1',
    )

    loginAs('MANAGER')
    mockApproveAdjustment.mockResolvedValue({
      adjustment: { id: 'a1', status: 'APPROVED' },
      movement: { id: 'm1' },
      balance: { quantity: '4' },
    })
    mockRejectAdjustment.mockResolvedValue({ id: 'a2', status: 'REJECTED' })
    expect(
      (await request(app).patch('/api/stock/adjustments/a1/approve')).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/stock/adjustments/a2/reject')
          .send({ reason: 'Rejected' })
      ).status,
    ).toBe(200)
    expect(mockApproveAdjustment).toHaveBeenCalledWith('a1', 'user_1')
    expect(mockRejectAdjustment).toHaveBeenCalledWith(
      'a2',
      { reason: 'Rejected' },
      'user_1',
    )
  })
})
