import { prisma } from '../config/db'
import type { Prisma, Member } from '@prisma/client'

export type MemberWithParty = Prisma.MemberGetPayload<{ include: { party: true } }>

export interface MemberListFilters {
  page: number
  limit: number
  search?: string
  status?: Prisma.MemberWhereInput['status']
}

export const memberRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async findPartyById(id: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma
    return client.party.findUnique({ where: { id } })
  },

  async findByPartyId(partyId: string, tx?: Prisma.TransactionClient): Promise<Member | null> {
    const client = tx ?? prisma
    return client.member.findUnique({ where: { partyId } })
  },

  async findByMembershipNumber(
    membershipNumber: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Member | null> {
    const client = tx ?? prisma
    return client.member.findUnique({ where: { membershipNumber } })
  },

  async createParty(data: Prisma.PartyCreateInput, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma
    return client.party.create({ data })
  },

  async createMember(
    data: Prisma.MemberCreateInput,
    tx?: Prisma.TransactionClient,
  ): Promise<MemberWithParty> {
    const client = tx ?? prisma
    return client.member.create({ data, include: { party: true } })
  },

  async createCustomer(data: Prisma.CustomerCreateInput, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma
    return client.customer.create({ data })
  },

  async findMany(filters: MemberListFilters): Promise<{ items: MemberWithParty[]; total: number }> {
    const where: Prisma.MemberWhereInput = {}

    if (filters.status) where.status = filters.status

    if (filters.search) {
      const search = filters.search
      where.OR = [
        { membershipNumber: { contains: search, mode: 'insensitive' } },
        { party: { is: { name: { contains: search, mode: 'insensitive' } } } },
        { party: { is: { phone: { contains: search, mode: 'insensitive' } } } },
      ]
    }

    const skip = (filters.page - 1) * filters.limit
    const [items, total] = await Promise.all([
      prisma.member.findMany({
        where,
        include: { party: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.member.count({ where }),
    ])

    return { items, total }
  },

  async findById(id: string): Promise<MemberWithParty | null> {
    return prisma.member.findUnique({ where: { id }, include: { party: true } })
  },

  async update(id: string, data: Prisma.MemberUpdateInput): Promise<MemberWithParty> {
    return prisma.member.update({ where: { id }, data, include: { party: true } })
  },
}
