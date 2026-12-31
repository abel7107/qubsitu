import { prisma } from '../config/db'
import type { Prisma, Supplier } from '@prisma/client'

const supplierInclude = {
  party: true,
} satisfies Prisma.SupplierInclude

export type SupplierWithParty = Prisma.SupplierGetPayload<{
  include: typeof supplierInclude
}>

export interface SupplierListFilters {
  page: number
  limit: number
  search?: string
  status?: Prisma.SupplierWhereInput['status']
  type?: Prisma.PartyWhereInput['type']
}

export const supplierRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async findPartyById(id: string, tx: Prisma.TransactionClient) {
    return tx.party.findUnique({ where: { id } })
  },

  async findByPartyId(
    partyId: string,
    tx: Prisma.TransactionClient,
  ): Promise<Supplier | null> {
    return tx.supplier.findUnique({ where: { partyId } })
  },

  async createParty(data: Prisma.PartyCreateInput, tx: Prisma.TransactionClient) {
    return tx.party.create({ data })
  },

  async create(
    data: Prisma.SupplierCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<SupplierWithParty> {
    return tx.supplier.create({ data, include: supplierInclude })
  },

  async findMany(
    filters: SupplierListFilters,
  ): Promise<{ items: SupplierWithParty[]; total: number }> {
    const where: Prisma.SupplierWhereInput = {}
    if (filters.status) where.status = filters.status

    const partyWhere: Prisma.PartyWhereInput = {}
    if (filters.type) partyWhere.type = filters.type
    if (filters.search) {
      partyWhere.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    if (filters.type || filters.search) {
      where.party = { is: partyWhere }
    }

    const skip = (filters.page - 1) * filters.limit
    const [items, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: supplierInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.supplier.count({ where }),
    ])
    return { items, total }
  },

  async findById(id: string): Promise<SupplierWithParty | null> {
    return prisma.supplier.findUnique({
      where: { id },
      include: supplierInclude,
    })
  },

  async update(id: string, data: Prisma.SupplierUpdateInput): Promise<SupplierWithParty> {
    return prisma.supplier.update({
      where: { id },
      data,
      include: supplierInclude,
    })
  },
}
