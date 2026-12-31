import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { prisma, connectDb, disconnectDb } from '../config/db'
import { productService } from '../services/productService'
import { stockRepository } from '../repositories/stockRepository'
import { stockService } from '../services/stockService'

const createdProductIds: string[] = []
let managerEmployeeId = ''
let storeManagerEmployeeId = ''
let managerId = ''
let storeManagerId = ''
let categoryId = ''
let sequence = 0
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

function nextSequence(): string {
  sequence += 1
  return String(sequence).padStart(4, '0')
}

function productInput(value: string) {
  return {
    code: `INT-STOCK-${runSuffix}-${value}`,
    name: `INT Stock Product ${runSuffix}-${value}`,
    categoryId,
    unit: 'KG' as const,
    minimumStock: 2,
    sellingPrice: 10,
  }
}

async function createProduct(value = nextSequence()) {
  const product = await productService.register(productInput(value), managerId)
  createdProductIds.push(product.id)
  return product
}

function inInput(productId: string, value: string, quantity = 5, unitCost = 10) {
  return {
    productId,
    quantity,
    unitCost,
    source: 'Opening stock',
    sourceReference: `OPEN-${value}`,
    idempotencyKey: `stock-in-${runSuffix}-${value}`,
  }
}

beforeAll(async () => {
  await connectDb()
  const category = await prisma.productCategory.create({
    data: { name: 'Grain', description: 'Cereal grains', isActive: true },
  })
  categoryId = category.id
  const managerEmployee = await prisma.employee.create({
    data: {
      employeeNumber: `INT-STOCK-M-${runSuffix}`,
      fullName: 'Stock Integration Manager',
    },
  })
  managerEmployeeId = managerEmployee.id
  const manager = await prisma.user.create({
    data: {
      email: `stock.manager.${runSuffix}@test.local`,
      passwordHash: 'integration-test-hash',
      role: 'MANAGER',
      employee: { connect: { id: managerEmployee.id } },
    },
  })
  managerId = manager.id

  const storeManagerEmployee = await prisma.employee.create({
    data: {
      employeeNumber: `INT-STOCK-SM-${runSuffix}`,
      fullName: 'Stock Integration Store Manager',
    },
  })
  storeManagerEmployeeId = storeManagerEmployee.id
  const storeManager = await prisma.user.create({
    data: {
      email: `stock.store-manager.${runSuffix}@test.local`,
      passwordHash: 'integration-test-hash',
      role: 'STORE_MANAGER',
      employee: { connect: { id: storeManagerEmployee.id } },
    },
  })
  storeManagerId = storeManager.id
})

afterEach(async () => {
  vi.restoreAllMocks()
  const productIds = createdProductIds.splice(0)
  if (!productIds.length) return
  await prisma.stockMovement.deleteMany({ where: { productId: { in: productIds } } })
  await prisma.stockAdjustment.deleteMany({ where: { productId: { in: productIds } } })
  await prisma.stockBalance.deleteMany({ where: { productId: { in: productIds } } })
  await prisma.productPriceHistory.deleteMany({ where: { productId: { in: productIds } } })
  await prisma.product.deleteMany({ where: { id: { in: productIds } } })
})

afterAll(async () => {
  if (managerId) await prisma.user.delete({ where: { id: managerId } })
  if (storeManagerId) await prisma.user.delete({ where: { id: storeManagerId } })
  if (managerEmployeeId) await prisma.employee.delete({ where: { id: managerEmployeeId } })
  if (storeManagerEmployeeId) {
    await prisma.employee.delete({ where: { id: storeManagerEmployeeId } })
  }
  if (categoryId) await prisma.productCategory.delete({ where: { id: categoryId } })
  await disconnectDb()
})

describe('Stock Management integration (real PostgreSQL)', () => {
  it('initializes WAC and applies subsequent weighted-average receipts', async () => {
    const product = await createProduct()
    const first = await stockService.stockIn(
      inInput(product.id, nextSequence(), 4, 12.5),
      managerId,
    )
    expect(Number(first.balance.quantity)).toBe(4)
    expect(Number(first.balance.weightedAverageCost)).toBe(12.5)

    const second = await stockService.stockIn(
      inInput(product.id, nextSequence(), 6, 17.5),
      managerId,
    )
    expect(Number(second.balance.quantity)).toBe(10)
    expect(Number(second.balance.weightedAverageCost)).toBe(15.5)
    expect(Number(second.movement.totalCost)).toBe(105)
  })

  it('values Stock Out at current WAC and prevents negative stock', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 5, 10), managerId)
    const output = await stockService.stockOut(
      {
        productId: product.id,
        quantity: 3,
        source: 'Internal use',
        sourceReference: 'USE-1',
        idempotencyKey: `stock-out-${runSuffix}-one`,
      },
      storeManagerId,
    )
    expect(Number(output.balance.quantity)).toBe(2)
    expect(Number(output.balance.weightedAverageCost)).toBe(10)
    expect(Number(output.movement.unitCost)).toBe(10)
    expect(Number(output.movement.totalCost)).toBe(30)

    await expect(
      stockService.stockOut(
        {
          productId: product.id,
          quantity: 3,
          source: 'Internal use',
          idempotencyKey: `stock-out-${runSuffix}-two`,
        },
        storeManagerId,
      ),
    ).rejects.toMatchObject({ statusCode: 409 })
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(2)
  })

  it('serializes concurrent Stock Out requests to prevent negative balances', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 5, 4), managerId)
    const results = await Promise.allSettled([
      stockService.stockOut(
        {
          productId: product.id,
          quantity: 4,
          source: 'Issue',
          idempotencyKey: `stock-out-${runSuffix}-race-a`,
        },
        storeManagerId,
      ),
      stockService.stockOut(
        {
          productId: product.id,
          quantity: 4,
          source: 'Issue',
          idempotencyKey: `stock-out-${runSuffix}-race-b`,
        },
        storeManagerId,
      ),
    ])
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1)
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(1)
  })

  it('deduplicates retries using the same idempotency key', async () => {
    const product = await createProduct()
    const input = inInput(product.id, nextSequence(), 3, 5)
    const first = await stockService.stockIn(input, managerId)
    const retry = await stockService.stockIn(input, managerId)
    expect(retry.movement.id).toBe(first.movement.id)
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(3)
    expect(await prisma.stockMovement.count({ where: { productId: product.id } })).toBe(1)
  })

  it('rejects inactive and missing Products for stock operations', async () => {
    const product = await createProduct()
    await productService.updateStatus(product.id, 'INACTIVE')
    await expect(
      stockService.stockIn(inInput(product.id, nextSequence()), managerId),
    ).rejects.toMatchObject({ statusCode: 400 })
    await expect(
      stockService.stockIn(inInput('missing-product', nextSequence()), managerId),
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('creates only posted movements and preserves Product identity snapshots', async () => {
    const product = await createProduct()
    const received = await stockService.stockIn(
      inInput(product.id, nextSequence(), 5, 8),
      managerId,
    )
    await productService.update(product.id, { name: 'Renamed Product' }, managerId)
    const result = await stockService.listMovements({
      page: 1,
      limit: 10,
      search: received.movement.reference,
    })
    expect(result.items).toHaveLength(1)
    expect(result.items[0].productName).toBe(product.name)
    expect(result.items[0].productCode).toBe(product.code)
    expect(result.items[0].type).toBe('STOCK_IN')
    expect(result.items[0].recordedBy.fullName).toBe('Stock Integration Manager')
  })

  it('keeps pending and rejected adjustments from changing stock', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 5, 10), managerId)
    const before = await stockService.getBalance(product.id)
    const pending = await stockService.createAdjustment(
      {
        productId: product.id,
        direction: 'DECREASE',
        quantity: 1,
        reason: 'Damaged units',
        idempotencyKey: `adjust-${runSuffix}-reject`,
      },
      storeManagerId,
    )
    expect(pending.status).toBe('PENDING')
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(
      Number(before.quantity),
    )

    const rejected = await stockService.rejectAdjustment(
      pending.id,
      { reason: 'Request not supported' },
      managerId,
    )
    expect(rejected.status).toBe('REJECTED')
    expect(rejected.rejectionReason).toBe('Request not supported')
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(5)
    expect(await prisma.stockMovement.count({ where: { productId: product.id } })).toBe(1)
  })

  it('approves adjustments at current WAC and preserves balance cost', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 5, 10), managerId)
    const adjustment = await stockService.createAdjustment(
      {
        productId: product.id,
        direction: 'INCREASE',
        quantity: 2,
        reason: 'Verified count increase',
        idempotencyKey: `adjust-${runSuffix}-approve`,
      },
      storeManagerId,
    )
    const approved = await stockService.approveAdjustment(adjustment.id, managerId)
    expect(approved.adjustment.status).toBe('APPROVED')
    expect(approved.movement.type).toBe('ADJUSTMENT_IN')
    expect(Number(approved.movement.unitCost)).toBe(10)
    expect(Number(approved.balance.quantity)).toBe(7)
    expect(Number(approved.balance.weightedAverageCost)).toBe(10)
    await expect(
      stockService.approveAdjustment(adjustment.id, managerId),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('rejects positive adjustments without a positive current balance', async () => {
    const product = await createProduct()
    await expect(
      stockService.createAdjustment(
        {
          productId: product.id,
          direction: 'INCREASE',
          quantity: 1,
          reason: 'Count correction',
          idempotencyKey: `adjust-${runSuffix}-no-balance`,
        },
        storeManagerId,
      ),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('blocks unit changes while stock exists and permits them after quantity reaches zero', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 1, 5), managerId)
    await expect(
      productService.update(product.id, { unit: 'QT' }, managerId),
    ).rejects.toMatchObject({ statusCode: 409 })

    await stockService.stockOut(
      {
        productId: product.id,
        quantity: 1,
        source: 'Issue',
        idempotencyKey: `stock-out-${runSuffix}-zero`,
      },
      storeManagerId,
    )
    const updated = await productService.update(product.id, { unit: 'QT' }, managerId)
    expect(updated.unit).toBe('QT')
    const movement = await prisma.stockMovement.findFirstOrThrow({
      where: { productId: product.id },
      orderBy: { movementDate: 'asc' },
    })
    expect(movement.unit).toBe('KG')
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(0)
  })

  it('rolls back balance changes when movement persistence fails', async () => {
    const product = await createProduct()
    vi.spyOn(stockRepository, 'createMovement').mockRejectedValue(
      new Error('forced movement failure'),
    )
    await expect(
      stockService.stockIn(inInput(product.id, nextSequence()), managerId),
    ).rejects.toThrow('forced movement failure')
    expect(await prisma.stockBalance.findUnique({ where: { productId: product.id } })).toBeNull()
    expect(await prisma.stockMovement.count({ where: { productId: product.id } })).toBe(0)
  })

  it('rolls back approved adjustment when movement persistence fails', async () => {
    const product = await createProduct()
    await stockService.stockIn(inInput(product.id, nextSequence(), 4, 7), managerId)
    const adjustment = await stockService.createAdjustment(
      {
        productId: product.id,
        direction: 'DECREASE',
        quantity: 1,
        reason: 'Damaged',
        idempotencyKey: `adjust-${runSuffix}-rollback`,
      },
      storeManagerId,
    )
    vi.spyOn(stockRepository, 'createMovement').mockRejectedValue(
      new Error('forced movement failure'),
    )
    await expect(
      stockService.approveAdjustment(adjustment.id, managerId),
    ).rejects.toThrow('forced movement failure')
    expect(Number((await stockService.getBalance(product.id)).quantity)).toBe(4)
    expect(
      (await prisma.stockAdjustment.findUniqueOrThrow({ where: { id: adjustment.id } })).status,
    ).toBe('PENDING')
  })

  it('filters balances, including products without an initialized balance', async () => {
    const product = await createProduct()
    const balances = await stockService.listBalances({
      page: 1,
      limit: 10,
      search: product.code,
      stockStatus: 'OUT_OF_STOCK',
    })
    expect(balances.items).toHaveLength(1)
    expect(balances.items[0].initialized).toBe(false)
    expect(Number(balances.items[0].quantity)).toBe(0)
    expect(balances.items[0].stockStatus).toBe('OUT_OF_STOCK')
  })
})
