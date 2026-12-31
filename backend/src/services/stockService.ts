import { randomUUID } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { createError } from '../middleware/error'
import { productRepository } from '../repositories/productRepository'
import { stockRepository } from '../repositories/stockRepository'
import type {
  RawStockBalance,
  StockAdjustmentWithDetails,
  StockMovementWithEmployee,
} from '../repositories/stockRepository'
import type {
  CreateStockAdjustmentInput,
  CreateStockInInput,
  CreateStockOutInput,
  ListStockAdjustmentsQuery,
  ListStockBalancesQuery,
  ListStockMovementsQuery,
  RejectStockAdjustmentInput,
} from '../validators/stock'

const zero = new Prisma.Decimal(0)

export interface StockBalanceRecord {
  productId: string
  productCode: string
  productName: string
  category: string
  productStatus: string
  unit: string
  quantity: Prisma.Decimal
  minimumStock: Prisma.Decimal
  weightedAverageCost: Prisma.Decimal
  inventoryValue: Prisma.Decimal
  initialized: boolean
  stockStatus: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
}

export interface StockListResult<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface StockOperationResult {
  movement: StockMovementWithEmployee
  balance: StockBalanceRecord
}

export interface StockAdjustmentApprovalResult {
  adjustment: StockAdjustmentWithDetails
  movement: StockMovementWithEmployee
  balance: StockBalanceRecord
}

function decimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value.toString())
}

function currency(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
}

function newReference(prefix: 'SI' | 'SO' | 'ADJ' | 'MOV'): string {
  return `${prefix}-${randomUUID().toUpperCase()}`
}

function stockStatus(
  quantity: Prisma.Decimal,
  minimumStock: Prisma.Decimal,
): StockBalanceRecord['stockStatus'] {
  if (quantity.lessThanOrEqualTo(0)) return 'OUT_OF_STOCK'
  if (quantity.lessThanOrEqualTo(minimumStock)) return 'LOW_STOCK'
  return 'IN_STOCK'
}

function balanceRecord(
  product: {
    id: string
    code: string
    name: string
    categoryId: string
    categoryName: string
    categoryIsActive: boolean
    unit: string
    status: string
    minimumStock: Prisma.Decimal
  },
  quantity: Prisma.Decimal,
  weightedAverageCost: Prisma.Decimal,
  initialized: boolean,
): StockBalanceRecord {
  return {
    productId: product.id,
    productCode: product.code,
    productName: product.name,
    category: product.categoryName,
    productStatus: product.status,
    unit: product.unit,
    quantity,
    minimumStock: product.minimumStock,
    weightedAverageCost,
    inventoryValue: currency(quantity.mul(weightedAverageCost)),
    initialized,
    stockStatus: stockStatus(quantity, product.minimumStock),
  }
}

function productToBalanceRecord(product: {
  id: string
  code: string
  name: string
  category: { id: string; name: string; isActive: boolean } | null
  unit: string
  status: string
  minimumStock: Prisma.Decimal
}): {
  id: string
  code: string
  name: string
  categoryId: string
  categoryName: string
  categoryIsActive: boolean
  unit: string
  status: string
  minimumStock: Prisma.Decimal
} {
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    categoryId: product.category?.id ?? '',
    categoryName: product.category?.name ?? '',
    categoryIsActive: product.category?.isActive ?? false,
    unit: product.unit,
    status: product.status,
    minimumStock: product.minimumStock,
  }
}

function mapRawBalance(row: RawStockBalance): StockBalanceRecord {
  const quantity = decimal(row.quantity)
  const weightedAverageCost = decimal(row.weightedAverageCost)
  const minimumStock = decimal(row.minimumStock)
  return {
    productId: row.productId,
    productCode: row.productCode,
    productName: row.productName,
    category: row.categoryName,
    productStatus: row.productStatus,
    unit: row.unit,
    quantity,
    minimumStock,
    weightedAverageCost,
    inventoryValue: currency(quantity.mul(weightedAverageCost)),
    initialized: row.initialized,
    stockStatus: stockStatus(quantity, minimumStock),
  }
}

function rethrowPrismaError(error: unknown): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code
    if (code === 'P2002') {
      throw createError('A request with this idempotency key already exists', 409)
    }
    if (code === 'P2025') {
      throw createError('Stock record not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Product or employee record was not found', 404)
    }
    if (code === 'P2034') {
      throw createError('Stock changed concurrently; retry the operation', 409)
    }
  }
  throw error
}

async function getEmployeeId(
  userId: string,
  tx: Prisma.TransactionClient,
): Promise<string> {
  const employeeId = await stockRepository.findEmployeeIdByUserId(userId, tx)
  if (!employeeId) throw createError('Employee account not found', 403)
  return employeeId
}

async function findProductForOperation(
  productId: string,
  tx: Prisma.TransactionClient,
  requireActive: boolean,
) {
  const locked = await productRepository.lockForStockOperation(productId, tx)
  if (!locked) throw createError('Product not found', 404)
  const product = await stockRepository.findProduct(productId, tx)
  if (!product) throw createError('Product not found', 404)
  if (requireActive && product.status !== 'ACTIVE') {
    throw createError('Stock operations require an active Product', 400)
  }
  return product
}

function duplicateMovement(
  movement: StockMovementWithEmployee,
  input: CreateStockInInput | CreateStockOutInput,
  type: 'STOCK_IN' | 'STOCK_OUT',
  unitCost?: Prisma.Decimal,
): void {
  const matches =
    movement.productId === input.productId &&
    movement.type === type &&
    movement.quantity.equals(decimal(input.quantity)) &&
    movement.source === input.source &&
    movement.sourceReference === (input.sourceReference ?? null) &&
    (unitCost === undefined || movement.unitCost.equals(unitCost))
  if (!matches) {
    throw createError('Idempotency key was already used for a different request', 409)
  }
}

async function existingBalanceRecord(
  product: Awaited<ReturnType<typeof stockRepository.findProduct>>,
  tx: Prisma.TransactionClient,
): Promise<StockBalanceRecord> {
  if (!product) throw createError('Product not found', 404)
  const current = await stockRepository.findBalance(product.id, tx)
  return balanceRecord(
    productToBalanceRecord(product),
    current?.quantity ?? zero,
    current?.weightedAverageCost ?? zero,
    current !== null,
  )
}

async function recordStockIn(
  input: CreateStockInInput,
  userId: string,
): Promise<StockOperationResult> {
  try {
    return await stockRepository.transaction(async (tx) => {
      const employeeId = await getEmployeeId(userId, tx)
      const product = await findProductForOperation(input.productId, tx, false)
      const duplicate = await stockRepository.findMovementByKey(input.idempotencyKey, tx)
      if (duplicate) {
        duplicateMovement(duplicate, input, 'STOCK_IN', decimal(input.unitCost))
        return {
          movement: duplicate,
          balance: await existingBalanceRecord(product, tx),
        }
      }
      if (product.status !== 'ACTIVE') {
        throw createError('Stock operations require an active Product', 400)
      }

      const current = await stockRepository.findBalance(product.id, tx)
      const currentQuantity = current?.quantity ?? zero
      const currentWac = current?.weightedAverageCost ?? zero
      const quantity = decimal(input.quantity)
      const unitCost = decimal(input.unitCost)
      const newQuantity = currentQuantity.plus(quantity)
      const newWac = currentQuantity.isZero()
        ? unitCost.toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP)
        : currentQuantity
            .mul(currentWac)
            .plus(quantity.mul(unitCost))
            .dividedBy(newQuantity)
            .toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP)
      await stockRepository.saveBalance(product.id, newQuantity, newWac, tx)
      const movement = await stockRepository.createMovement(
        {
          reference: newReference('SI'),
          idempotencyKey: input.idempotencyKey,
          productId: product.id,
          productCode: product.code,
          productName: product.name,
          type: 'STOCK_IN',
          quantity,
          unit: product.unit,
          unitCost,
          totalCost: currency(quantity.mul(unitCost)),
          balanceAfter: newQuantity,
          source: input.source,
          sourceReference: input.sourceReference ?? null,
          recordedByEmployeeId: employeeId,
        },
        tx,
      )
      return {
        movement,
        balance: balanceRecord(productToBalanceRecord(product), newQuantity, newWac, true),
      }
    })
  } catch (error) {
    rethrowPrismaError(error)
  }
}

async function recordStockOut(
  input: CreateStockOutInput,
  userId: string,
): Promise<StockOperationResult> {
  try {
    return await stockRepository.transaction(async (tx) => {
      const employeeId = await getEmployeeId(userId, tx)
      const product = await findProductForOperation(input.productId, tx, false)
      const duplicate = await stockRepository.findMovementByKey(input.idempotencyKey, tx)
      if (duplicate) {
        duplicateMovement(duplicate, input, 'STOCK_OUT')
        return {
          movement: duplicate,
          balance: await existingBalanceRecord(product, tx),
        }
      }
      if (product.status !== 'ACTIVE') {
        throw createError('Stock operations require an active Product', 400)
      }

      const current = await stockRepository.findBalance(product.id, tx)
      const currentQuantity = current?.quantity ?? zero
      const currentWac = current?.weightedAverageCost ?? zero
      const quantity = decimal(input.quantity)
      if (!current || currentQuantity.lessThan(quantity)) {
        throw createError('Insufficient stock for this operation', 409)
      }
      const newQuantity = currentQuantity.minus(quantity)
      const totalCost = currency(quantity.mul(currentWac))
      await stockRepository.saveBalance(product.id, newQuantity, currentWac, tx)
      const movement = await stockRepository.createMovement(
        {
          reference: newReference('SO'),
          idempotencyKey: input.idempotencyKey,
          productId: product.id,
          productCode: product.code,
          productName: product.name,
          type: 'STOCK_OUT',
          quantity,
          unit: product.unit,
          unitCost: currentWac,
          totalCost,
          balanceAfter: newQuantity,
          source: input.source,
          sourceReference: input.sourceReference ?? null,
          recordedByEmployeeId: employeeId,
        },
        tx,
      )
      return {
        movement,
        balance: balanceRecord(productToBalanceRecord(product), newQuantity, currentWac, true),
      }
    })
  } catch (error) {
    rethrowPrismaError(error)
  }
}

async function stockInWithinTransaction(
  tx: Prisma.TransactionClient,
  input: CreateStockInInput,
  userId: string,
): Promise<StockOperationResult> {
  const employeeId = await getEmployeeId(userId, tx)
  const product = await findProductForOperation(input.productId, tx, false)
  const duplicate = await stockRepository.findMovementByKey(input.idempotencyKey, tx)
  if (duplicate) {
    duplicateMovement(duplicate, input, 'STOCK_IN', decimal(input.unitCost))
    return {
      movement: duplicate,
      balance: await existingBalanceRecord(product, tx),
    }
  }
  if (product.status !== 'ACTIVE') {
    throw createError('Stock operations require an active Product', 400)
  }
  const current = await stockRepository.findBalance(input.productId, tx)
  const currentQuantity = current?.quantity ?? zero
  const currentWac = current?.weightedAverageCost ?? zero
  const quantity = decimal(input.quantity)
  const unitCost = decimal(input.unitCost)
  const newQuantity = currentQuantity.plus(quantity)
  const newWac = currentQuantity.isZero()
    ? unitCost.toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP)
    : currentQuantity
        .mul(currentWac)
        .plus(quantity.mul(unitCost))
        .dividedBy(newQuantity)
        .toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP)
  await stockRepository.saveBalance(input.productId, newQuantity, newWac, tx)
  const movement = await stockRepository.createMovement(
    {
      reference: newReference('SI'),
      idempotencyKey: input.idempotencyKey,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      type: 'STOCK_IN',
      quantity,
      unit: product.unit,
      unitCost,
      totalCost: currency(quantity.mul(unitCost)),
      balanceAfter: newQuantity,
      source: input.source,
      sourceReference: input.sourceReference ?? null,
      recordedByEmployeeId: employeeId,
    },
    tx,
  )
  return {
    movement,
    balance: balanceRecord(productToBalanceRecord(product), newQuantity, newWac, true),
  }
}

async function stockOutWithinTransaction(
  tx: Prisma.TransactionClient,
  input: CreateStockOutInput,
  userId: string,
): Promise<StockOperationResult> {
  const employeeId = await getEmployeeId(userId, tx)
  const product = await findProductForOperation(input.productId, tx, false)
  const duplicate = await stockRepository.findMovementByKey(input.idempotencyKey, tx)
  if (duplicate) {
    duplicateMovement(duplicate, input, 'STOCK_OUT')
    return {
      movement: duplicate,
      balance: await existingBalanceRecord(product, tx),
    }
  }
  if (product.status !== 'ACTIVE') {
    throw createError('Stock operations require an active Product', 400)
  }
  const current = await stockRepository.findBalance(input.productId, tx)
  const currentQuantity = current?.quantity ?? zero
  const currentWac = current?.weightedAverageCost ?? zero
  const quantity = decimal(input.quantity)
  if (!current || currentQuantity.lessThan(quantity)) {
    throw createError('Insufficient stock for this operation', 409)
  }
  const newQuantity = currentQuantity.minus(quantity)
  const totalCost = currency(quantity.mul(currentWac))
  await stockRepository.saveBalance(input.productId, newQuantity, currentWac, tx)
  const movement = await stockRepository.createMovement(
    {
      reference: newReference('SO'),
      idempotencyKey: input.idempotencyKey,
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      type: 'STOCK_OUT',
      quantity,
      unit: product.unit,
      unitCost: currentWac,
      totalCost,
      balanceAfter: newQuantity,
      source: input.source,
      sourceReference: input.sourceReference ?? null,
      recordedByEmployeeId: employeeId,
    },
    tx,
  )
  return {
    movement,
    balance: balanceRecord(productToBalanceRecord(product), newQuantity, currentWac, true),
  }
}

export const stockService = {
  async listBalances(
    query: ListStockBalancesQuery,
  ): Promise<StockListResult<StockBalanceRecord>> {
    const result = await stockRepository.findBalanceList(query)
    return {
      items: result.items.map(mapRawBalance),
      pagination: {
        page: query.page,
        limit: query.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / query.limit),
      },
    }
  },

  async getBalance(productId: string): Promise<StockBalanceRecord> {
    const result = await stockRepository.findBalanceDetail(productId)
    if (!result) throw createError('Product not found', 404)
    const balance = result.stockBalance
    return balanceRecord(
      productToBalanceRecord(result),
      balance?.quantity ?? zero,
      balance?.weightedAverageCost ?? zero,
      balance !== null,
    )
  },

  async stockIn(input: CreateStockInInput, userId: string): Promise<StockOperationResult> {
    return recordStockIn(input, userId)
  },

  async stockOut(input: CreateStockOutInput, userId: string): Promise<StockOperationResult> {
    return recordStockOut(input, userId)
  },
  async stockInInTransaction(
    tx: Prisma.TransactionClient,
    input: CreateStockInInput,
    userId: string,
  ): Promise<StockOperationResult> {
    return stockInWithinTransaction(tx, input, userId)
  },
  async stockOutInTransaction(
    tx: Prisma.TransactionClient,
    input: CreateStockOutInput,
    userId: string,
  ): Promise<StockOperationResult> {
    return stockOutWithinTransaction(tx, input, userId)
  },

  async listMovements(
    query: ListStockMovementsQuery,
  ): Promise<StockListResult<StockMovementWithEmployee>> {
    const result = await stockRepository.listMovements(query)
    return {
      items: result.items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / query.limit),
      },
    }
  },

  async getMovement(id: string): Promise<StockMovementWithEmployee> {
    const movement = await stockRepository.findMovementById(id)
    if (!movement) throw createError('Stock movement not found', 404)
    return movement
  },

  async listAdjustments(
    query: ListStockAdjustmentsQuery,
  ): Promise<StockListResult<StockAdjustmentWithDetails>> {
    const result = await stockRepository.listAdjustments(query)
    return {
      items: result.items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total: result.total,
        totalPages: Math.ceil(result.total / query.limit),
      },
    }
  },

  async createAdjustment(
    input: CreateStockAdjustmentInput,
    userId: string,
  ): Promise<StockAdjustmentWithDetails> {
    try {
      return await stockRepository.transaction(async (tx) => {
        const employeeId = await getEmployeeId(userId, tx)
        const product = await findProductForOperation(input.productId, tx, false)
        const duplicate = await stockRepository.findAdjustmentByKey(input.idempotencyKey, tx)
        if (duplicate) {
          const matches =
            duplicate.productId === input.productId &&
            duplicate.direction === input.direction &&
            duplicate.quantity.equals(decimal(input.quantity)) &&
            duplicate.reason === input.reason
          if (!matches) {
            throw createError(
              'Idempotency key was already used for a different request',
              409,
            )
          }
          return duplicate
        }
        if (input.direction === 'INCREASE') {
          const balance = await stockRepository.findBalance(product.id, tx)
          if (!balance || balance.quantity.lessThanOrEqualTo(0)) {
            throw createError(
              'Positive adjustments require an existing positive balance to value at current WAC',
              400,
            )
          }
        }
        return stockRepository.createAdjustment(
          {
            reference: newReference('ADJ'),
            idempotencyKey: input.idempotencyKey,
            productId: product.id,
            productCode: product.code,
            productName: product.name,
            direction: input.direction,
            quantity: decimal(input.quantity),
            unit: product.unit,
            reason: input.reason,
            requestedByEmployeeId: employeeId,
          },
          tx,
        )
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async approveAdjustment(
    id: string,
    userId: string,
  ): Promise<StockAdjustmentApprovalResult> {
    try {
      return await stockRepository.transaction(async (tx) => {
        const initial = await stockRepository.findAdjustment(id, tx)
        if (!initial) throw createError('Stock adjustment not found', 404)
        const employeeId = await getEmployeeId(userId, tx)
        const product = await findProductForOperation(initial.productId, tx, false)
        const adjustment = await stockRepository.findAdjustment(id, tx)
        if (!adjustment) throw createError('Stock adjustment not found', 404)
        if (adjustment.status !== 'PENDING') {
          throw createError('Only pending adjustments can be approved', 409)
        }
        if (adjustment.unit !== product.unit) {
          throw createError('Product unit changed; adjustment needs reconciliation', 409)
        }
        const current = await stockRepository.findBalance(product.id, tx)
        if (!current) throw createError('Stock balance not found', 409)
        const quantity = adjustment.quantity
        const currentQuantity = current.quantity
        const wac = current.weightedAverageCost

        if (adjustment.direction === 'INCREASE' && currentQuantity.lessThanOrEqualTo(0)) {
          throw createError(
            'Positive adjustments require a positive balance to value at current WAC',
            409,
          )
        }
        if (adjustment.direction === 'DECREASE' && currentQuantity.lessThan(quantity)) {
          throw createError('Insufficient stock to approve this adjustment', 409)
        }

        const newQuantity =
          adjustment.direction === 'INCREASE'
            ? currentQuantity.plus(quantity)
            : currentQuantity.minus(quantity)
        await stockRepository.saveBalance(product.id, newQuantity, wac, tx)
        const movement = await stockRepository.createMovement(
          {
            reference: newReference('MOV'),
            idempotencyKey: `adjustment-${adjustment.id}`,
            productId: product.id,
            productCode: adjustment.productCode,
            productName: adjustment.productName,
            type:
              adjustment.direction === 'INCREASE' ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
            quantity,
            unit: adjustment.unit,
            unitCost: wac,
            totalCost: currency(quantity.mul(wac)),
            balanceAfter: newQuantity,
            source: 'Stock adjustment',
            sourceReference: adjustment.reference,
            reason: adjustment.reason,
            adjustmentId: adjustment.id,
            recordedByEmployeeId: employeeId,
          },
          tx,
        )
        const approved = await stockRepository.transitionAdjustment(
          adjustment.id,
          {
            status: 'APPROVED',
            decidedByEmployeeId: employeeId,
            decidedAt: new Date(),
            rejectionReason: null,
          },
          tx,
        )
        if (!approved) {
          throw createError('Adjustment was already decided', 409)
        }
        return {
          adjustment: approved,
          movement,
          balance: balanceRecord(productToBalanceRecord(product), newQuantity, wac, true),
        }
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async rejectAdjustment(
    id: string,
    input: RejectStockAdjustmentInput,
    userId: string,
  ): Promise<StockAdjustmentWithDetails> {
    try {
      return await stockRepository.transaction(async (tx) => {
        const employeeId = await getEmployeeId(userId, tx)
        const adjustment = await stockRepository.findAdjustment(id, tx)
        if (!adjustment) throw createError('Stock adjustment not found', 404)
        if (adjustment.status !== 'PENDING') {
          throw createError('Only pending adjustments can be rejected', 409)
        }
        const rejected = await stockRepository.transitionAdjustment(
          id,
          {
            status: 'REJECTED',
            decidedByEmployeeId: employeeId,
            decidedAt: new Date(),
            rejectionReason: input.reason,
          },
          tx,
        )
        if (!rejected) throw createError('Adjustment was already decided', 409)
        return rejected
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },
}
