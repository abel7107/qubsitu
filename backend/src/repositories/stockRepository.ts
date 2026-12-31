import { prisma } from '../config/db'
import { Prisma } from '@prisma/client'

const movementInclude = {
  recordedBy: {
    select: { id: true, employeeNumber: true, fullName: true },
  },
} satisfies Prisma.StockMovementInclude

const adjustmentInclude = {
  requestedBy: {
    select: { id: true, employeeNumber: true, fullName: true },
  },
  decidedBy: {
    select: { id: true, employeeNumber: true, fullName: true },
  },
  movement: { include: movementInclude },
} satisfies Prisma.StockAdjustmentInclude

export type StockMovementWithEmployee = Prisma.StockMovementGetPayload<{
  include: typeof movementInclude
}>
export type StockAdjustmentWithDetails = Prisma.StockAdjustmentGetPayload<{
  include: typeof adjustmentInclude
}>

export interface StockBalanceFilters {
  page: number
  limit: number
  search?: string
  category?: string
  stockStatus?: string
  productStatus?: string
}

export interface StockMovementFilters {
  page: number
  limit: number
  search?: string
  productId?: string
  type?: Prisma.StockMovementWhereInput['type']
  fromDate?: Date
  toDate?: Date
}

export interface StockAdjustmentFilters {
  page: number
  limit: number
  search?: string
  productId?: string
  status?: Prisma.StockAdjustmentWhereInput['status']
}

export interface RawStockBalance {
  productId: string
  productCode: string
  productName: string
  categoryId: string
  categoryName: string
  categoryIsActive: boolean
  unit: string
  productStatus: string
  quantity: string
  weightedAverageCost: string
  minimumStock: string
  initialized: boolean
}

export const stockRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work)
  },

  async findEmployeeIdByUserId(
    userId: string,
    tx: Prisma.TransactionClient,
  ): Promise<string | null> {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { employeeId: true },
    })
    return user?.employeeId ?? null
  },

  async findProduct(id: string, tx: Prisma.TransactionClient) {
    return tx.product.findUnique({
      where: { id },
      include: { category: { select: { id: true, name: true, isActive: true } } },
    })
  },

  async findBalance(productId: string, tx: Prisma.TransactionClient) {
    return tx.stockBalance.findUnique({ where: { productId } })
  },

  async saveBalance(
    productId: string,
    quantity: Prisma.Decimal,
    weightedAverageCost: Prisma.Decimal,
    tx: Prisma.TransactionClient,
  ) {
    return tx.stockBalance.upsert({
      where: { productId },
      create: { productId, quantity, weightedAverageCost },
      update: { quantity, weightedAverageCost },
    })
  },

  async createMovement(
    data: Prisma.StockMovementUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<StockMovementWithEmployee> {
    return tx.stockMovement.create({ data, include: movementInclude })
  },

  async findMovementByKey(
    idempotencyKey: string,
    tx: Prisma.TransactionClient,
  ): Promise<StockMovementWithEmployee | null> {
    return tx.stockMovement.findUnique({
      where: { idempotencyKey },
      include: movementInclude,
    })
  },

  async findMovementById(id: string): Promise<StockMovementWithEmployee | null> {
    return prisma.stockMovement.findUnique({
      where: { id },
      include: movementInclude,
    })
  },

  async listMovements(
    filters: StockMovementFilters,
  ): Promise<{ items: StockMovementWithEmployee[]; total: number }> {
    const where: Prisma.StockMovementWhereInput = {}
    if (filters.productId) where.productId = filters.productId
    if (filters.type) where.type = filters.type
    if (filters.search) {
      where.OR = [
        { reference: { contains: filters.search, mode: 'insensitive' } },
        { productName: { contains: filters.search, mode: 'insensitive' } },
        { productCode: { contains: filters.search, mode: 'insensitive' } },
        { source: { contains: filters.search, mode: 'insensitive' } },
        { sourceReference: { contains: filters.search, mode: 'insensitive' } },
        { reason: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    if (filters.fromDate || filters.toDate) {
      const movementDate: Prisma.DateTimeFilter = {}
      if (filters.fromDate) movementDate.gte = filters.fromDate
      if (filters.toDate) {
        const toDateExclusive = new Date(filters.toDate)
        toDateExclusive.setUTCDate(toDateExclusive.getUTCDate() + 1)
        movementDate.lt = toDateExclusive
      }
      where.movementDate = movementDate
    }
    const [items, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: movementInclude,
        orderBy: [{ movementDate: 'desc' }, { id: 'desc' }],
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.stockMovement.count({ where }),
    ])
    return { items, total }
  },

  async findAdjustment(
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<StockAdjustmentWithDetails | null> {
    return tx.stockAdjustment.findUnique({
      where: { id },
      include: adjustmentInclude,
    })
  },

  async findAdjustmentByKey(
    idempotencyKey: string,
    tx: Prisma.TransactionClient,
  ): Promise<StockAdjustmentWithDetails | null> {
    return tx.stockAdjustment.findUnique({
      where: { idempotencyKey },
      include: adjustmentInclude,
    })
  },

  async createAdjustment(
    data: Prisma.StockAdjustmentUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<StockAdjustmentWithDetails> {
    return tx.stockAdjustment.create({ data, include: adjustmentInclude })
  },

  async updateAdjustment(
    id: string,
    data: Prisma.StockAdjustmentUpdateInput,
    tx: Prisma.TransactionClient,
  ): Promise<StockAdjustmentWithDetails> {
    return tx.stockAdjustment.update({
      where: { id },
      data,
      include: adjustmentInclude,
    })
  },

  async transitionAdjustment(
    id: string,
    data: Prisma.StockAdjustmentUncheckedUpdateManyInput,
    tx: Prisma.TransactionClient,
  ): Promise<StockAdjustmentWithDetails | null> {
    const updated = await tx.stockAdjustment.updateMany({
      where: { id, status: 'PENDING' },
      data,
    })
    if (updated.count !== 1) return null
    return this.findAdjustment(id, tx)
  },

  async listAdjustments(
    filters: StockAdjustmentFilters,
  ): Promise<{ items: StockAdjustmentWithDetails[]; total: number }> {
    const where: Prisma.StockAdjustmentWhereInput = {}
    if (filters.productId) where.productId = filters.productId
    if (filters.status) where.status = filters.status
    if (filters.search) {
      where.OR = [
        { reference: { contains: filters.search, mode: 'insensitive' } },
        { productName: { contains: filters.search, mode: 'insensitive' } },
        { productCode: { contains: filters.search, mode: 'insensitive' } },
        { reason: { contains: filters.search, mode: 'insensitive' } },
      ]
    }
    const [items, total] = await Promise.all([
      prisma.stockAdjustment.findMany({
        where,
        include: adjustmentInclude,
        orderBy: [{ requestedAt: 'desc' }, { id: 'desc' }],
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.stockAdjustment.count({ where }),
    ])
    return { items, total }
  },

  async findBalanceList(
    filters: StockBalanceFilters,
  ): Promise<{ items: RawStockBalance[]; total: number }> {
    const whereParts: Prisma.Sql[] = []
    if (filters.search) {
      const pattern = `%${filters.search}%`
      whereParts.push(
        Prisma.sql`(p."name" ILIKE ${pattern} OR p."code" ILIKE ${pattern})`,
      )
    }
    if (filters.category) {
      whereParts.push(Prisma.sql`p."categoryId" = ${filters.category}`)
    }
    if (filters.productStatus) {
      whereParts.push(Prisma.sql`p."status" = ${filters.productStatus}::"ProductStatus"`)
    }
    if (filters.stockStatus === 'OUT_OF_STOCK') {
      whereParts.push(Prisma.sql`COALESCE(b."quantity", 0) <= 0`)
    } else if (filters.stockStatus === 'LOW_STOCK') {
      whereParts.push(Prisma.sql`COALESCE(b."quantity", 0) <= p."minimumStock"`)
    } else if (filters.stockStatus === 'IN_STOCK') {
      whereParts.push(Prisma.sql`COALESCE(b."quantity", 0) > p."minimumStock"`)
    }
    const where = whereParts.length
      ? Prisma.sql`WHERE ${Prisma.join(whereParts, ' AND ')}`
      : Prisma.empty
    const select = Prisma.sql`
      FROM "Product" p
      JOIN "ProductCategory" c ON c."id" = p."categoryId"
      LEFT JOIN "StockBalance" b ON b."productId" = p."id"
      ${where}
    `
    const [items, count] = await Promise.all([
      prisma.$queryRaw<RawStockBalance[]>(Prisma.sql`
        SELECT
          p."id" AS "productId",
          p."code" AS "productCode",
          p."name" AS "productName",
          p."categoryId" AS "categoryId",
          c."name" AS "categoryName",
          c."isActive" AS "categoryIsActive",
          p."unit"::text AS "unit",
          p."status"::text AS "productStatus",
          COALESCE(b."quantity", 0)::text AS "quantity",
          COALESCE(b."weightedAverageCost", 0)::text AS "weightedAverageCost",
          p."minimumStock"::text AS "minimumStock",
          (b."id" IS NOT NULL) AS "initialized"
        ${select}
        ORDER BY p."name" ASC, p."id" ASC
        LIMIT ${filters.limit} OFFSET ${(filters.page - 1) * filters.limit}
      `),
      prisma.$queryRaw<Array<{ total: bigint }>>(Prisma.sql`
        SELECT COUNT(*) AS "total"
        ${select}
      `),
    ])
    return { items, total: Number(count[0]?.total ?? 0) }
  },

  async findBalanceDetail(productId: string) {
    return prisma.product.findUnique({
      where: { id: productId },
      include: {
        stockBalance: true,
        category: { select: { id: true, name: true, isActive: true } },
      },
    })
  },
}
