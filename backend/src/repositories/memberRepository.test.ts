import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../config/db'
import { memberRepository } from './memberRepository'

vi.mock('../config/db', () => ({
  prisma: {
    member: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockFindMany = prisma.member.findMany as unknown as MockFn
const mockCount = prisma.member.count as unknown as MockFn

beforeEach(() => {
  vi.clearAllMocks()
  mockFindMany.mockResolvedValue([])
  mockCount.mockResolvedValue(0)
})

describe('memberRepository.findMany', () => {
  it('searches Party name, phone, and membership number with filtering, pagination, and stable ordering', async () => {
    await memberRepository.findMany({
      page: 3,
      limit: 10,
      search: 'alex',
      status: 'INACTIVE',
    })

    expect(mockFindMany).toHaveBeenCalledWith({
      where: {
        status: 'INACTIVE',
        OR: [
          { membershipNumber: { contains: 'alex', mode: 'insensitive' } },
          { party: { is: { name: { contains: 'alex', mode: 'insensitive' } } } },
          { party: { is: { phone: { contains: 'alex', mode: 'insensitive' } } } },
        ],
      },
      include: { party: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: 20,
      take: 10,
    })
    expect(mockCount).toHaveBeenCalledWith({
      where: expect.objectContaining({ status: 'INACTIVE' }),
    })
  })
})
