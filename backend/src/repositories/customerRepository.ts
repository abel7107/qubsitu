import { prisma } from '../config/db'
import type { Customer, Prisma } from '@prisma/client'
import type { CustomerClassification } from '../validators/customer'

const customerInclude = {
  party: {
    include: {
      member: true,
    },
  },
} satisfies Prisma.CustomerInclude

export type CustomerWithParty = Prisma.CustomerGetPayload<{
  include: typeof customerInclude
}>

export interface CustomerListFilters {
  page: number
  limit: number
  search?: string
  status?: Prisma.CustomerWhereInput['status']
  classification?: CustomerClassification
}

export const customerRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async findPartyById(id: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma
    return client.party.findUnique({ where: { id } })
  },

  async findByPartyId(
    partyId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Customer | null> {
    const client = tx ?? prisma
    return client.customer.findUnique({ where: { partyId } })
  },

  async createParty(data: Prisma.PartyCreateInput, tx: Prisma.TransactionClient) {
    return tx.party.create({ data })
  },

  async create(
    data: Prisma.CustomerCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<CustomerWithParty> {
    return tx.customer.create({ data, include: customerInclude })
  },

  async findMany(
    filters: CustomerListFilters,
  ): Promise<{ items: CustomerWithParty[]; total: number }> {
    const where: Prisma.CustomerWhereInput = {}
    if (filters.status) where.status = filters.status

    const partyWhere: Prisma.PartyWhereInput = {}
    if (filters.search) {
      partyWhere.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    if (filters.classification === 'MEMBER') {
      partyWhere.member = { isNot: null }
    } else if (filters.classification === 'NON_MEMBER') {
      partyWhere.member = { is: null }
    }
    if (filters.search || filters.classification) {
      where.party = { is: partyWhere }
    }

    const skip = (filters.page - 1) * filters.limit
    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: customerInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.customer.count({ where }),
    ])
    return { items, total }
  },

  async findById(id: string): Promise<CustomerWithParty | null> {
    return prisma.customer.findUnique({
      where: { id },
      include: customerInclude,
    })
  },

  async update(
    id: string,
    data: Prisma.CustomerUpdateInput,
  ): Promise<CustomerWithParty> {
    return prisma.customer.update({
      where: { id },
      data,
      include: customerInclude,
    })
  },
}
