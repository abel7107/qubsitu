import { prisma } from '../config/db'
import { Prisma, type Product } from '@prisma/client'

const productDetailInclude = {
  priceHistory: {
    orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
  },
} satisfies Prisma.ProductInclude

export type ProductWithPriceHistory = Prisma.ProductGetPayload<{
  include: typeof productDetailInclude
}>

export interface ProductListFilters {
  page: number
  limit: number
  search?: string
  categoryId?: Prisma.ProductWhereInput['categoryId']
  status?: Prisma.ProductWhereInput['status']
}

export const productRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async create(data: Prisma.ProductCreateInput, tx: Prisma.TransactionClient): Promise<Product> {
    return tx.product.create({ data })
  },

  async createPriceHistory(
    data: Prisma.ProductPriceHistoryUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ) {
    return tx.productPriceHistory.create({ data })
  },

  async lockForStockOperation(
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<boolean> {
    const locked = await tx.$queryRaw<Array<{ id: string }>>(
      Prisma.sql`SELECT "id" FROM "Product" WHERE "id" = ${id} FOR UPDATE`,
    )
    return locked.length > 0
  },

  async findStockBalanceByProductId(id: string, tx: Prisma.TransactionClient) {
    return tx.stockBalance.findUnique({ where: { productId: id } })
  },

  async countPendingAdjustments(id: string, tx: Prisma.TransactionClient): Promise<number> {
    return tx.stockAdjustment.count({
      where: { productId: id, status: 'PENDING' },
    })
  },

  async findMany(
    filters: ProductListFilters,
  ): Promise<{ items: Product[]; total: number }> {
    const where: Prisma.ProductWhereInput = {}
    if (filters.categoryId) where.categoryId = filters.categoryId
    if (filters.status) where.status = filters.status
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { code: { contains: filters.search, mode: 'insensitive' } },
      ]
    }

    const skip = (filters.page - 1) * filters.limit
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.product.count({ where }),
    ])
    return { items, total }
  },

  async findById(
    id: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ): Promise<ProductWithPriceHistory | null> {
    return tx.product.findUnique({
      where: { id },
      include: productDetailInclude,
    })
  },

  async findPriceHistory(id: string) {
    return prisma.productPriceHistory.findMany({
      where: { productId: id },
      orderBy: [{ effectiveDate: 'desc' }, { createdAt: 'desc' }],
    })
  },

  async update(
    id: string,
    data: Prisma.ProductUpdateInput,
    tx: Prisma.TransactionClient,
  ): Promise<Product> {
    return tx.product.update({ where: { id }, data })
  },
}
