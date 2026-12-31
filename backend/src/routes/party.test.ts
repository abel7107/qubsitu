import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { verifyAccessToken, extractTokenFromHeader } from '../config/jwt'
import { partyService } from '../services/partyService'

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

vi.mock('../services/partyService', () => ({
  partyService: {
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
const mockCreate = partyService.create as unknown as MockFn
const mockList = partyService.list as unknown as MockFn
const mockGetById = partyService.getById as unknown as MockFn
const mockUpdate = partyService.update as unknown as MockFn
const mockUpdateStatus = partyService.updateStatus as unknown as MockFn

const party = {
  id: 'party_1',
  type: 'ORGANIZATION',
  name: 'Acme',
  phone: '0700000000',
  email: null,
  address: '12 Main St',
  contactPerson: null,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function loginAs(role: string) {
  mockExtract.mockReturnValue('valid-token')
  mockVerify.mockReturnValue({ sub: 'user_1', email: 'u@test.local', role, tokenVersion: 0 })
  mockUserFindUnique.mockResolvedValue({
    id: 'user_1',
    email: 'u@test.local',
    role,
    status: 'ACTIVE',
    tokenVersion: 0,
    employee: { id: 'emp_1', status: 'ACTIVE' },
  })
}

let app: ReturnType<typeof createApp>

beforeEach(() => {
  vi.clearAllMocks()
  app = createApp()
})

const validCreateBody = {
  type: 'ORGANIZATION',
  name: 'Acme',
  phone: '0700000000',
  address: '12 Main St',
}

describe('Party route authorization', () => {
  it('returns 401 when unauthenticated', async () => {
    mockExtract.mockReturnValue(null)

    const res = await request(app).get('/api/parties')

    expect(res.status).toBe(401)
  })

  it.each([
    ['post', '/api/parties', validCreateBody],
    ['get', '/api/parties', undefined],
    ['get', '/api/parties/party_1', undefined],
    ['patch', '/api/parties/party_1', { name: 'Updated' }],
    ['patch', '/api/parties/party_1/status', { status: 'INACTIVE' }],
  ] as const)('returns 403 for non-Manager roles on %s %s', async (method, path, body) => {
    loginAs('SELLER')

    let req = request(app)[method](path)
    if (body) req = req.send(body)
    const res = await req

    expect(res.status).toBe(403)
    expect(res.body.success).toBe(false)
  })
})

describe('Party endpoints for Manager', () => {
  beforeEach(() => {
    loginAs('MANAGER')
  })

  it('POST /api/parties creates a party', async () => {
    mockCreate.mockResolvedValue(party)

    const res = await request(app).post('/api/parties').send(validCreateBody)

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ success: true, data: { party } })
    expect(mockCreate).toHaveBeenCalledWith(validCreateBody)
  })

  it('POST /api/parties returns 400 with validation details', async () => {
    const res = await request(app).post('/api/parties').send({ type: 'INDIVIDUAL', name: ' ' })

    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error.message).toContain('Validation failed')
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('GET /api/parties lists parties with pagination', async () => {
    mockList.mockResolvedValue({
      parties: [party],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    const res = await request(app).get('/api/parties?page=1&limit=20&search=acme')

    expect(res.status).toBe(200)
    expect(res.body.data.parties).toHaveLength(1)
    expect(res.body.data.pagination.total).toBe(1)
    expect(mockList).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: 'acme',
      type: undefined,
      status: undefined,
    })
  })

  it('GET /api/parties/:id returns a party', async () => {
    mockGetById.mockResolvedValue(party)

    const res = await request(app).get('/api/parties/party_1')

    expect(res.status).toBe(200)
    expect(res.body.data.party.id).toBe('party_1')
  })

  it('GET /api/parties/:id returns 404 when missing', async () => {
    mockGetById.mockRejectedValue(
      Object.assign(new Error('Party not found'), { statusCode: 404 }),
    )

    const res = await request(app).get('/api/parties/missing')

    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
  })

  it('PATCH /api/parties/:id updates a party', async () => {
    mockUpdate.mockResolvedValue({ ...party, name: 'Updated' })

    const res = await request(app).patch('/api/parties/party_1').send({ name: 'Updated' })

    expect(res.status).toBe(200)
    expect(res.body.data.party.name).toBe('Updated')
    expect(mockUpdate).toHaveBeenCalledWith('party_1', { name: 'Updated' })
  })

  it('PATCH /api/parties/:id/status updates only status', async () => {
    mockUpdateStatus.mockResolvedValue({ ...party, status: 'INACTIVE' })

    const res = await request(app)
      .patch('/api/parties/party_1/status')
      .send({ status: 'INACTIVE' })

    expect(res.status).toBe(200)
    expect(res.body.data.party.status).toBe('INACTIVE')
    expect(mockUpdateStatus).toHaveBeenCalledWith('party_1', 'INACTIVE')
  })

  it('PATCH /api/parties/:id/status rejects invalid status', async () => {
    const res = await request(app)
      .patch('/api/parties/party_1/status')
      .send({ status: 'DELETED' })

    expect(res.status).toBe(400)
    expect(mockUpdateStatus).not.toHaveBeenCalled()
  })
})
