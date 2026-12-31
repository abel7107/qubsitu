import { prisma } from '../config/db'
import { Prisma, type ProductCategory } from '@prisma/client'

export type { ProductCategory }

export interface ProductCategoryListFilters {
  page: number
  limit: number
  search?: string
  isActive?: boolean
}

export const productCategoryRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async create(
    data: Prisma.ProductCategoryCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<ProductCategory> {
    return tx.productCategory.create({ data })
  },

  async findById(id: string): Promise<ProductCategory | null> {
    return prisma.productCategory.findUnique({ where: { id } })
  },

  async findByName(name: string): Promise<ProductCategory | null> {
    return prisma.productCategory.findUnique({ where: { name } })
  },

  async countByNameExcludingId(name: string, excludeId: string): Promise<number> {
    return prisma.productCategory.count({
      where: { name, NOT: { id: excludeId } },
    })
  },

  async findMany(
    filters: ProductCategoryListFilters,
  ): Promise<{ items: ProductCategory[]; total: number }> {
    const where: Prisma.ProductCategoryWhereInput = {}
    if (filters.isActive !== undefined) where.isActive = filters.isActive
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ]
    }

    const skip = (filters.page - 1) * filters.limit
    const [items, total] = await Promise.all([
      prisma.productCategory.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip,
        take: filters.limit,
      }),
      prisma.productCategory.count({ where }),
    ])
    return { items, total }
  },

  async update(
    id: string,
    data: Prisma.ProductCategoryUpdateInput,
    tx: Prisma.TransactionClient,
  ): Promise<ProductCategory> {
    return tx.productCategory.update({ where: { id }, data })
  },
}
