import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { productCategoryService } from '../services/productCategoryService'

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

vi.mock('../services/productCategoryService', () => ({
  productCategoryService: {
    create: vi.fn(),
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
const mockCreate = productCategoryService.create as unknown as MockFn
const mockList = productCategoryService.list as unknown as MockFn
const mockGetById = productCategoryService.getById as unknown as MockFn
const mockUpdate = productCategoryService.update as unknown as MockFn
const mockUpdateStatus = productCategoryService.updateStatus as unknown as MockFn

const category = {
  id: 'cat_1',
  name: 'Grain',
  description: 'Cereal grains',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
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

describe('Product category route authorization', () => {
  it.each([
    ['post', '/api/product-categories', { name: 'Grain' }],
    ['get', '/api/product-categories', undefined],
    ['get', '/api/product-categories/cat_1', undefined],
    ['patch', '/api/product-categories/cat_1', { name: 'Updated' }],
    ['patch', '/api/product-categories/cat_1/status', { isActive: false }],
  ] as const)('rejects unauthenticated %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    expect((await req).status).toBe(401)
  })

  it.each([
    ['post', '/api/product-categories', { name: 'Grain' }],
    ['patch', '/api/product-categories/cat_1', { name: 'Updated' }],
    ['patch', '/api/product-categories/cat_1/status', { isActive: false }],
  ] as const)('rejects non-Manager category writes on %s %s', async (method, path, body) => {
    loginAs('STORE_MANAGER')
    const response = await request(app)[method](path).send(body)
    expect(response.status).toBe(403)
  })
})

describe('Product category endpoints', () => {
  beforeEach(() => loginAs('MANAGER'))

  it('creates a category', async () => {
    mockCreate.mockResolvedValue(category)
    const response = await request(app)
      .post('/api/product-categories')
      .send({ name: 'Grain', description: 'Cereal grains' })
    expect(response.status).toBe(201)
    expect(response.body.data.category.name).toBe('Grain')
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Grain', description: 'Cereal grains' }),
    )
  })

  it('lists categories with pagination', async () => {
    mockList.mockResolvedValue({
      items: [category],
      total: 1,
    })
    const response = await request(app).get(
      '/api/product-categories?page=1&limit=20&search=Grain&isActive=true',
    )
    expect(response.status).toBe(200)
    expect(response.body.data.pagination.total).toBe(1)
    expect(mockList).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: 'Grain',
      isActive: true,
    })
  })

  it('gets a category by id', async () => {
    mockGetById.mockResolvedValue(category)
    const response = await request(app).get('/api/product-categories/cat_1')
    expect(response.status).toBe(200)
    expect(response.body.data.category.id).toBe('cat_1')
    expect(mockGetById).toHaveBeenCalledWith('cat_1')
  })

  it('updates a category', async () => {
    mockUpdate.mockResolvedValue({ ...category, name: 'Grain Cereals' })
    const response = await request(app)
      .patch('/api/product-categories/cat_1')
      .send({ name: 'Grain Cereals' })
    expect(response.status).toBe(200)
    expect(mockUpdate).toHaveBeenCalledWith(
      'cat_1',
      expect.objectContaining({ name: 'Grain Cereals' }),
    )
  })

  it('activates and deactivates a category', async () => {
    mockUpdateStatus.mockResolvedValue({ ...category, isActive: false })
    const response = await request(app)
      .patch('/api/product-categories/cat_1/status')
      .send({ isActive: false })
    expect(response.status).toBe(200)
    expect(mockUpdateStatus).toHaveBeenCalledWith('cat_1', false)
  })

  it('rejects missing isActive on status update', async () => {
    const response = await request(app)
      .patch('/api/product-categories/cat_1/status')
      .send({})
    expect(response.status).toBe(400)
  })
})
