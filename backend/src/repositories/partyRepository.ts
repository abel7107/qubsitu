import { prisma } from '../config/db'
import type { Prisma, Party } from '@prisma/client'

export interface PartyListFilters {
  page: number
  limit: number
  search?: string
  type?: Prisma.PartyWhereInput['type']
  status?: Prisma.PartyWhereInput['status']
}

export const partyRepository = {
  async create(data: Prisma.PartyCreateInput): Promise<Party> {
    return prisma.party.create({ data })
  },

  async findById(id: string): Promise<Party | null> {
    return prisma.party.findUnique({ where: { id } })
  },

  async findMany(filters: PartyListFilters): Promise<{ items: Party[]; total: number }> {
    const where: Prisma.PartyWhereInput = {}

    if (filters.type) where.type = filters.type
    if (filters.status) where.status = filters.status

    if (filters.search) {
      const search = filters.search
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
      ]
    }

    const skip = (filters.page - 1) * filters.limit

    const [items, total] = await Promise.all([
      prisma.party.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.party.count({ where }),
    ])

    return { items, total }
  },

  async update(id: string, data: Prisma.PartyUpdateInput): Promise<Party> {
    return prisma.party.update({ where: { id }, data })
  },
}
