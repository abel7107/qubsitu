import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { productRepository } from '../repositories/productRepository'
import { stockRepository } from '../repositories/stockRepository'
import { stockService } from './stockService'
import {
  createStockInSchema,
  createStockOutSchema,
} from '../validators/stock'

vi.mock('../repositories/productRepository', () => ({
  productRepository: {
    lockForStockOperation: vi.fn(),
  },
}))

vi.mock('../repositories/stockRepository', () => ({
  stockRepository: {
    transaction: vi.fn(),
    findEmployeeIdByUserId: vi.fn(),
    findProduct: vi.fn(),
    findBalance: vi.fn(),
    saveBalance: vi.fn(),
    createMovement: vi.fn(),
    findMovementByKey: vi.fn(),
    findMovementById: vi.fn(),
    listMovements: vi.fn(),
    findAdjustment: vi.fn(),
    findAdjustmentByKey: vi.fn(),
    createAdjustment: vi.fn(),
    updateAdjustment: vi.fn(),
    transitionAdjustment: vi.fn(),
    listAdjustments: vi.fn(),
    findBalanceList: vi.fn(),
    findBalanceDetail: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockTransaction = stockRepository.transaction as unknown as MockFn
const mockEmployeeId = stockRepository.findEmployeeIdByUserId as unknown as MockFn
const mockFindProduct = stockRepository.findProduct as unknown as MockFn
const mockFindBalance = stockRepository.findBalance as unknown as MockFn
const mockSaveBalance = stockRepository.saveBalance as unknown as MockFn
const mockCreateMovement = stockRepository.createMovement as unknown as MockFn
const mockFindMovementByKey = stockRepository.findMovementByKey as unknown as MockFn
const mockLockProduct = productRepository.lockForStockOperation as unknown as MockFn
const mockFindAdjustment = stockRepository.findAdjustment as unknown as MockFn
const mockFindAdjustmentByKey = stockRepository.findAdjustmentByKey as unknown as MockFn
const mockCreateAdjustment = stockRepository.createAdjustment as unknown as MockFn
const mockTransitionAdjustment = stockRepository.transitionAdjustment as unknown as MockFn
const mockFindBalanceList = stockRepository.findBalanceList as unknown as MockFn
const mockListMovements = stockRepository.listMovements as unknown as MockFn
const mockListAdjustments = stockRepository.listAdjustments as unknown as MockFn

const tx = {}
const product = {
  id: 'product_1',
  code: 'GRN-WHT-001',
  name: 'Wheat',
  category: 'GRAIN' as const,
  description: null,
  unit: 'KG' as const,
  bagWeightKg: null,
  minimumStock: new Prisma.Decimal('2'),
  sellingPrice: new Prisma.Decimal('10'),
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}
const employee = {
  id: 'employee_1',
  employeeNumber: 'E-1',
  fullName: 'Manager Employee',
}
const movement = {
  id: 'movement_1',
  reference: 'SI-1',
  idempotencyKey: 'key-12345678',
  productId: product.id,
  productCode: product.code,
  productName: product.name,
  type: 'STOCK_IN' as const,
  quantity: new Prisma.Decimal('2'),
  unit: 'KG' as const,
  unitCost: new Prisma.Decimal('5'),
  totalCost: new Prisma.Decimal('10'),
  balanceAfter: new Prisma.Decimal('2'),
  source: 'Opening stock',
  sourceReference: null,
  reason: null,
  adjustmentId: null,
  recordedByEmployeeId: employee.id,
  movementDate: new Date('2026-01-01T00:00:00.000Z'),
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  recordedBy: employee,
}
const adjustment = {
  id: 'adjustment_1',
  reference: 'ADJ-1',
  idempotencyKey: 'adjustment-key-123456',
  productId: product.id,
  productCode: product.code,
  productName: product.name,
  direction: 'DECREASE' as const,
  quantity: new Prisma.Decimal('1'),
  unit: 'KG' as const,
  reason: 'Count correction',
  status: 'PENDING' as const,
  requestedByEmployeeId: 'store_employee',
  decidedByEmployeeId: null,
  rejectionReason: null,
  requestedAt: new Date('2026-01-01T00:00:00.000Z'),
  decidedAt: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  requestedBy: { ...employee, id: 'store_employee' },
  decidedBy: null,
  movement: null,
}

const stockInInput = {
  productId: product.id,
  quantity: 2,
  unitCost: 5,
  source: 'Opening stock',
  idempotencyKey: 'stock-in-key-123456',
}

beforeEach(() => {
  vi.clearAllMocks()
  mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
    work(tx),
  )
  mockEmployeeId.mockResolvedValue(employee.id)
  mockLockProduct.mockResolvedValue(true)
  mockFindProduct.mockResolvedValue(product)
  mockFindBalance.mockResolvedValue(null)
  mockSaveBalance.mockResolvedValue({})
  mockFindMovementByKey.mockResolvedValue(null)
  mockCreateMovement.mockResolvedValue(movement)
  mockFindAdjustment.mockResolvedValue(adjustment)
  mockFindAdjustmentByKey.mockResolvedValue(null)
  mockCreateAdjustment.mockResolvedValue(adjustment)
  mockTransitionAdjustment.mockResolvedValue({ ...adjustment, status: 'APPROVED' })
})

describe('Stock request validation', () => {
  it('rejects zero or negative quantities and negative incoming costs', () => {
    expect(createStockInSchema.safeParse({ ...stockInInput, quantity: 0 }).success).toBe(false)
    expect(createStockInSchema.safeParse({ ...stockInInput, quantity: -1 }).success).toBe(false)
    expect(createStockInSchema.safeParse({ ...stockInInput, unitCost: -0.01 }).success).toBe(false)
    expect(
      createStockOutSchema.safeParse({
        productId: product.id,
        quantity: -1,
        source: 'Issue',
        idempotencyKey: 'stock-out-key-1234',
      }).success,
    ).toBe(false)
  })
})

describe('Stock In and Stock Out', () => {
  it('initializes WAC from the first incoming cost', async () => {
    await stockService.stockIn(stockInInput, 'user_1')
    expect(mockSaveBalance).toHaveBeenCalledWith(
      product.id,
      new Prisma.Decimal('2'),
      new Prisma.Decimal('5.000000'),
      tx,
    )
    expect(mockCreateMovement).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'STOCK_IN', unitCost: new Prisma.Decimal('5') }),
      tx,
    )
  })

  it('calculates the subsequent weighted average cost', async () => {
    mockFindBalance.mockResolvedValue({
      productId: product.id,
      quantity: new Prisma.Decimal('2'),
      weightedAverageCost: new Prisma.Decimal('10'),
    })
    await stockService.stockIn(
      { ...stockInInput, quantity: 3, unitCost: 20 },
      'user_1',
    )
    expect(mockSaveBalance).toHaveBeenCalledWith(
      product.id,
      new Prisma.Decimal('5'),
      new Prisma.Decimal('16.000000'),
      tx,
    )
  })

  it('uses current WAC for Stock Out and prevents insufficient stock', async () => {
    mockFindBalance.mockResolvedValue({
      productId: product.id,
      quantity: new Prisma.Decimal('10'),
      weightedAverageCost: new Prisma.Decimal('7.5'),
    })
    await stockService.stockOut(
      {
        productId: product.id,
        quantity: 3,
        source: 'Internal use',
        idempotencyKey: 'stock-out-key-123456',
      },
      'user_1',
    )
    expect(mockSaveBalance).toHaveBeenCalledWith(
      product.id,
      new Prisma.Decimal('7'),
      new Prisma.Decimal('7.5'),
      tx,
    )
    expect(mockCreateMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'STOCK_OUT',
        unitCost: new Prisma.Decimal('7.5'),
        totalCost: new Prisma.Decimal('22.5'),
        balanceAfter: new Prisma.Decimal('7'),
      }),
      tx,
    )

    mockFindBalance.mockResolvedValue({
      productId: product.id,
      quantity: new Prisma.Decimal('2'),
      weightedAverageCost: new Prisma.Decimal('7.5'),
    })
    await expect(
      stockService.stockOut(
        {
          productId: product.id,
          quantity: 3,
          source: 'Internal use',
          idempotencyKey: 'stock-out-key-abcdefgh',
        },
        'user_1',
      ),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('returns an existing movement for an idempotent retry without updating balance again', async () => {
    mockFindMovementByKey.mockResolvedValue({
      ...movement,
      idempotencyKey: stockInInput.idempotencyKey,
    })
    const result = await stockService.stockIn(stockInInput, 'user_1')
    expect(result.movement.id).toBe(movement.id)
    expect(mockSaveBalance).not.toHaveBeenCalled()
    expect(mockCreateMovement).not.toHaveBeenCalled()
  })

  it('rejects inactive products and missing product ids', async () => {
    mockFindProduct.mockResolvedValue({ ...product, status: 'INACTIVE' })
    await expect(stockService.stockIn(stockInInput, 'user_1')).rejects.toMatchObject({
      statusCode: 400,
    })
    mockLockProduct.mockResolvedValue(false)
    await expect(stockService.stockIn(stockInInput, 'user_1')).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})

describe('Stock adjustments', () => {
  it('creates a pending request without changing balance', async () => {
    const result = await stockService.createAdjustment(
      {
        productId: product.id,
        direction: 'DECREASE',
        quantity: 1,
        reason: 'Count correction',
        idempotencyKey: 'adjust-key-12345678',
      },
      'store_user',
    )
    expect(result.status).toBe('PENDING')
    expect(mockSaveBalance).not.toHaveBeenCalled()
    expect(mockCreateAdjustment).toHaveBeenCalledWith(
      expect.objectContaining({ direction: 'DECREASE' }),
      tx,
    )
  })

  it('uses current WAC on approved increases and records a movement atomically', async () => {
    mockFindBalance.mockResolvedValue({
      productId: product.id,
      quantity: new Prisma.Decimal('5'),
      weightedAverageCost: new Prisma.Decimal('12.5'),
    })
    mockFindAdjustment.mockResolvedValue({ ...adjustment, direction: 'INCREASE' })
    const result = await stockService.approveAdjustment('adjustment_1', 'manager_user')
    expect(result.adjustment.status).toBe('APPROVED')
    expect(mockSaveBalance).toHaveBeenCalledWith(
      product.id,
      new Prisma.Decimal('6'),
      new Prisma.Decimal('12.5'),
      tx,
    )
    expect(mockCreateMovement).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ADJUSTMENT_IN',
        unitCost: new Prisma.Decimal('12.5'),
        totalCost: new Prisma.Decimal('12.5'),
      }),
      tx,
    )
  })

  it('rejects positive adjustments without an existing positive balance', async () => {
    await expect(
      stockService.createAdjustment(
        {
          productId: product.id,
          direction: 'INCREASE',
          quantity: 1,
          reason: 'Found stock',
          idempotencyKey: 'adjust-key-abcdefgh',
        },
        'store_user',
      ),
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('rejects a request without changing stock', async () => {
    mockTransitionAdjustment.mockResolvedValue({ ...adjustment, status: 'REJECTED' })
    const result = await stockService.rejectAdjustment(
      adjustment.id,
      { reason: 'Insufficient evidence' },
      'manager_user',
    )
    expect(result.status).toBe('REJECTED')
    expect(mockSaveBalance).not.toHaveBeenCalled()
    expect(mockTransitionAdjustment).toHaveBeenCalledWith(
      adjustment.id,
      expect.objectContaining({
        status: 'REJECTED',
        rejectionReason: 'Insufficient evidence',
      }),
      tx,
    )
  })
})

describe('Stock listing', () => {
  it('passes filters and pagination to repositories', async () => {
    mockFindBalanceList.mockResolvedValue({ items: [], total: 0 })
    mockListMovements.mockResolvedValue({ items: [], total: 9 })
    mockListAdjustments.mockResolvedValue({ items: [], total: 4 })
    await stockService.listBalances({
      page: 1,
      limit: 10,
      stockStatus: 'LOW_STOCK',
    })
    const movements = await stockService.listMovements({
      page: 2,
      limit: 5,
      type: 'STOCK_OUT',
    })
    const adjustments = await stockService.listAdjustments({
      page: 1,
      limit: 10,
      status: 'PENDING',
    })
    expect(movements.pagination.totalPages).toBe(2)
    expect(adjustments.pagination.total).toBe(4)
    expect(mockFindBalanceList).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      stockStatus: 'LOW_STOCK',
    })
    expect(mockListMovements).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      type: 'STOCK_OUT',
    })
    expect(mockListAdjustments).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      status: 'PENDING',
    })
  })
})
