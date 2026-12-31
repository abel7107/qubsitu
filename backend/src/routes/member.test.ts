import { beforeEach, describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import { createApp } from '../app'
import { prisma } from '../config/db'
import { extractTokenFromHeader, verifyAccessToken } from '../config/jwt'
import { memberService } from '../services/memberService'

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

vi.mock('../services/memberService', () => ({
  memberService: {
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
const mockRegister = memberService.register as unknown as MockFn
const mockList = memberService.list as unknown as MockFn
const mockGetById = memberService.getById as unknown as MockFn
const mockUpdate = memberService.update as unknown as MockFn
const mockUpdateStatus = memberService.updateStatus as unknown as MockFn

const member = {
  id: 'member_1',
  partyId: 'party_1',
  membershipNumber: 'M-100',
  gender: 'FEMALE',
  registrationDate: '2026-04-15T00:00:00.000Z',
  status: 'ACTIVE',
  party: {
    id: 'party_1',
    type: 'INDIVIDUAL',
    name: 'Alex Member',
    phone: '0700000000',
    status: 'ACTIVE',
  },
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

describe('Member route authorization', () => {
  it.each([
    ['post', '/api/members', { partyId: 'party_1' }],
    ['get', '/api/members', undefined],
    ['get', '/api/members/member_1', undefined],
    ['patch', '/api/members/member_1', { gender: 'MALE' }],
    ['patch', '/api/members/member_1/status', { status: 'INACTIVE' }],
  ] as const)('rejects unauthenticated access to %s %s', async (method, path, body) => {
    mockExtract.mockReturnValue(null)
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    const res = await req
    expect(res.status).toBe(401)
  })

  it.each([
    ['post', '/api/members', { partyId: 'party_1' }],
    ['get', '/api/members', undefined],
    ['get', '/api/members/member_1', undefined],
    ['patch', '/api/members/member_1', { gender: 'MALE' }],
    ['patch', '/api/members/member_1/status', { status: 'INACTIVE' }],
  ] as const)('allows only Managers on %s %s', async (method, path, body) => {
    loginAs('SELLER')
    let req = request(app)[method](path)
    if (body) req = req.send(body)
    const res = await req
    expect(res.status).toBe(403)
  })
})

describe('Member endpoints for Manager', () => {
  beforeEach(() => loginAs('MANAGER'))

  it('registers a Member', async () => {
    mockRegister.mockResolvedValue(member)
    const res = await request(app).post('/api/members').send({
      partyId: 'party_1',
      membershipNumber: 'M-100',
      gender: 'FEMALE',
      registrationDate: '2026-04-15',
    })

    expect(res.status).toBe(201)
    expect(res.body.data.member.id).toBe('member_1')
    expect(mockRegister).toHaveBeenCalledWith({
      partyId: 'party_1',
      membershipNumber: 'M-100',
      gender: 'FEMALE',
      registrationDate: new Date('2026-04-15T00:00:00.000Z'),
    })
  })

  it('rejects organization registration before service execution', async () => {
    const res = await request(app).post('/api/members').send({
      party: {
        type: 'ORGANIZATION',
        name: 'Co-op',
        phone: '0700000000',
        address: '1 Main St',
      },
      membershipNumber: 'M-100',
      gender: 'FEMALE',
      registrationDate: '2026-04-15',
    })

    expect(res.status).toBe(400)
    expect(mockRegister).not.toHaveBeenCalled()
  })

  it('lists Members with search, status, and pagination filters', async () => {
    mockList.mockResolvedValue({
      members: [member],
      pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
    })
    const res = await request(app).get(
      '/api/members?page=2&limit=5&search=alex&status=ACTIVE',
    )

    expect(res.status).toBe(200)
    expect(res.body.data.members).toHaveLength(1)
    expect(mockList).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      search: 'alex',
      status: 'ACTIVE',
    })
  })

  it('supports get, update, and status endpoints', async () => {
    mockGetById.mockResolvedValue(member)
    mockUpdate.mockResolvedValue({ ...member, gender: 'MALE' })
    mockUpdateStatus.mockResolvedValue({ ...member, status: 'INACTIVE' })

    expect((await request(app).get('/api/members/member_1')).status).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/members/member_1')
          .send({ gender: 'MALE' })
      ).status,
    ).toBe(200)
    expect(
      (
        await request(app)
          .patch('/api/members/member_1/status')
          .send({ status: 'INACTIVE' })
      ).status,
    ).toBe(200)
  })
})
