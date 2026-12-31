import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { productService } from '../services/productService'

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

vi.mock('../services/productService', () => ({
  productService: {
    register: vi.fn(),
    list: vi.fn(),
    getById: vi.fn(),
    listPrices: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockUserFindUnique = prisma.user.findUnique as unknown as MockFn
const mockExtract = extractTokenFromHeader as unknown as MockFn
const mockVerify = verifyAccessToken as unknown as MockFn
const mockRegister = productService.register as unknown as MockFn
const mockList = productService.list as unknown as MockFn
const mockGetById = productService.getById as unknown as MockFn
const mockListPrices = productService.listPrices as unknown as MockFn
const mockUpdate = productService.update as unknown as MockFn
const mockUpdateStatus = productService.updateStatus as unknown as MockFn

const product = {
  id: 'product_1',
  code: 'GRN-WHT-001',
  name: 'Wheat',
  category: 'GRAIN',
  description: null,
  unit: 'QT',
  bagWeightKg: null,
  minimumStock: '10',
  sellingPrice: '3100',
  status: 'ACTIVE',
  priceHistory: [
    {
      id: 'price_1',
      previousPrice: null,
      newPrice: '3100',
      effectiveDate: '2026-01-01T00:00:00.000Z',
      changedBy: 'user_1',
    },
  ],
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

describe('Product route authorization', () => {
  it.each([
    ['post', '/api/products', { code: 'A', name: 'A', categoryId: 'cat_1', unit: 'KG', minimumStock: 0, sellingPrice: 0 }],
    ['get', '/api/products', undefined],
    ['get', '/api/products/product_1', undefined],
    ['get', '/api/products/product_1/prices', undefined],
    ['patch', '/api/products/product_1', { name: 'Updated' }],
    ['patch', '/api/products/product_1/status', { status: 'INACTIVE' }],
  ] as const)('rejects unauthenticated %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(401)
  })

  it.each([
    ['post', '/api/products', { code: 'A', name: 'A', categoryId: 'cat_1', unit: 'KG', minimumStock: 0, sellingPrice: 0 }],
    ['patch', '/api/products/product_1', { name: 'Updated' }],
    ['patch', '/api/products/product_1/status', { status: 'INACTIVE' }],
  ] as const)('rejects non-Manager product writes on %s %s', async (method, path, body) => {
    loginAs('STORE_MANAGER')
    const response = await request(app)[method](path).send(body)
    expect(response.status).toBe(403)
  })
})

describe('Product endpoints', () => {
  beforeEach(() => loginAs('MANAGER'))

  it('creates a Product and records the authenticated Manager id', async () => {
    mockRegister.mockResolvedValue(product)
    const response = await request(app).post('/api/products').send({
      code: 'GRN-WHT-001',
      name: 'Wheat',
      categoryId: 'cat_1',
      unit: 'QT',
      minimumStock: 10,
      sellingPrice: 3100,
    })
    expect(response.status).toBe(201)
    expect(response.body.data.product.code).toBe('GRN-WHT-001')
    expect(mockRegister).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 'cat_1', unit: 'QT' }),
      'user_1',
    )
  })

  it('rejects invalid bag weight and forbidden inventory fields', async () => {
    const invalidBag = await request(app).post('/api/products').send({
      code: 'BAG-1',
      name: 'Bag product',
      categoryId: 'cat_1',
      unit: 'BAG',
      minimumStock: 1,
      sellingPrice: 2,
    })
    const inventory = await request(app).post('/api/products').send({
      code: 'KG-1',
      name: 'Wheat',
      categoryId: 'cat_1',
      unit: 'KG',
      minimumStock: 1,
      sellingPrice: 2,
      currentStock: 10,
    })
    expect(invalidBag.status).toBe(400)
    expect(inventory.status).toBe(400)
    expect(mockRegister).not.toHaveBeenCalled()
  })

  it('lists filtered products with server pagination metadata', async () => {
    mockList.mockResolvedValue({
      products: [product],
      pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
    })
    const response = await request(app).get(
      '/api/products?page=2&limit=5&search=Wheat&categoryId=cat_1&status=ACTIVE',
    )
    expect(response.status).toBe(200)
    expect(response.body.data.pagination.totalPages).toBe(2)
    expect(mockList).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      search: 'Wheat',
      categoryId: 'cat_1',
      status: 'ACTIVE',
    })
  })

  it('returns details, price history and updates', async () => {
    mockGetById.mockResolvedValue(product)
    mockListPrices.mockResolvedValue(product.priceHistory)
    mockUpdate.mockResolvedValue(product)
    mockUpdateStatus.mockResolvedValue({ ...product, status: 'INACTIVE' })

    expect((await request(app).get('/api/products/product_1')).body.data.product.code).toBe('GRN-WHT-001')
    expect((await request(app).get('/api/products/product_1/prices')).body.data.prices).toHaveLength(1)
    expect(
      (await request(app).patch('/api/products/product_1').send({ name: 'Wheat grain' })).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/products/product_1/status')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
    expect(mockUpdate).toHaveBeenCalledWith('product_1', { name: 'Wheat grain' }, 'user_1')
    expect(mockUpdateStatus).toHaveBeenCalledWith('product_1', 'INACTIVE')
  })
})
