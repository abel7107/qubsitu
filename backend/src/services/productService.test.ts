import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { productRepository } from '../repositories/productRepository'
import { productService } from './productService'
import {
  createProductSchema,
  updateProductSchema,
} from '../validators/product'

vi.mock('../repositories/productRepository', () => ({
  productRepository: {
    transaction: vi.fn(),
    create: vi.fn(),
    createPriceHistory: vi.fn(),
    lockForStockOperation: vi.fn(),
    findStockBalanceByProductId: vi.fn(),
    countPendingAdjustments: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    findPriceHistory: vi.fn(),
    update: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockTransaction = productRepository.transaction as unknown as MockFn
const mockCreate = productRepository.create as unknown as MockFn
const mockCreatePriceHistory = productRepository.createPriceHistory as unknown as MockFn
const mockLockForStockOperation = productRepository.lockForStockOperation as unknown as MockFn
const mockFindStockBalance = productRepository.findStockBalanceByProductId as unknown as MockFn
const mockCountPendingAdjustments = productRepository.countPendingAdjustments as unknown as MockFn
const mockFindMany = productRepository.findMany as unknown as MockFn
const mockFindById = productRepository.findById as unknown as MockFn
const mockFindPriceHistory = productRepository.findPriceHistory as unknown as MockFn
const mockUpdate = productRepository.update as unknown as MockFn

const tx = {
  productCategory: {
    findUnique: vi.fn().mockResolvedValue({
      id: 'cat_1',
      name: 'Grain',
      isActive: true,
    }),
  },
}
const product = {
  id: 'product_1',
  code: 'GRN-WHT-001',
  name: 'Wheat',
  categoryId: 'cat_1',
  category: { id: 'cat_1', name: 'Grain', isActive: true },
  description: null,
  unit: 'QT' as const,
  bagWeightKg: null,
  minimumStock: new Prisma.Decimal('10'),
  sellingPrice: new Prisma.Decimal('100.00'),
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  priceHistory: [],
}

const createInput = {
  code: 'GRN-WHT-001',
  name: 'Wheat',
  categoryId: 'cat_1',
  unit: 'QT' as const,
  minimumStock: 10,
  sellingPrice: 100,
}

beforeEach(() => {
  vi.clearAllMocks()
  mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
    work(tx),
  )
  mockCreate.mockResolvedValue(product)
  mockCreatePriceHistory.mockResolvedValue({})
  mockLockForStockOperation.mockResolvedValue(true)
  mockFindStockBalance.mockResolvedValue(null)
  mockCountPendingAdjustments.mockResolvedValue(0)
  mockFindById.mockResolvedValue(product)
  mockUpdate.mockResolvedValue(product)
})

describe('Product request validation', () => {
  it('accepts only supported units', () => {
    expect(createProductSchema.safeParse(createInput).success).toBe(true)
    expect(createProductSchema.safeParse({ ...createInput, unit: 'UNIT' }).success).toBe(false)
    expect(createProductSchema.safeParse({ ...createInput, categoryId: '' }).success).toBe(false)
  })

  it('requires positive bag weight only for bag products', () => {
    const bag = { ...createInput, unit: 'BAG', bagWeightKg: 0 }
    const nonBag = { ...createInput, bagWeightKg: 10 }
    expect(createProductSchema.safeParse(bag).success).toBe(false)
    expect(createProductSchema.safeParse({ ...bag, bagWeightKg: 10 }).success).toBe(true)
    expect(createProductSchema.safeParse(nonBag).success).toBe(false)
    expect(createProductSchema.safeParse({ ...createInput, minimumStock: -1 }).success).toBe(false)
    expect(createProductSchema.safeParse({ ...createInput, sellingPrice: -1 }).success).toBe(false)
  })

  it('does not accept product code or inventory fields in ordinary updates', () => {
    expect(updateProductSchema.safeParse({ code: 'CHANGED' }).success).toBe(false)
    expect(updateProductSchema.safeParse({ currentStock: 12 }).success).toBe(false)
  })
})

describe('productService registration and listing', () => {
  it('creates initial price history in the same transaction', async () => {
    await expect(productService.register(createInput, 'manager_1')).resolves.toEqual(product)
    expect(mockTransaction).toHaveBeenCalledTimes(1)
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        code: createInput.code,
        sellingPrice: expect.any(Prisma.Decimal),
      }),
      tx,
    )
    expect(mockCreatePriceHistory).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: product.id,
        previousPrice: null,
        newPrice: expect.any(Prisma.Decimal),
        changedBy: 'manager_1',
      }),
      tx,
    )
  })

  it('maps database duplicate-code conflicts to HTTP 409', async () => {
    mockCreate.mockRejectedValue({ code: 'P2002' })
    await expect(productService.register(createInput, 'manager_1')).rejects.toMatchObject({
      statusCode: 409,
    })
  })

  it('passes server filters and computes consistent pagination metadata', async () => {
    mockFindMany.mockResolvedValue({ items: [product], total: 11 })
    const result = await productService.list({
      page: 2,
      limit: 5,
      search: 'Wheat',
      categoryId: 'cat_1',
      status: 'ACTIVE',
    })
    expect(mockFindMany).toHaveBeenCalledWith({
      page: 2,
      limit: 5,
      search: 'Wheat',
      categoryId: 'cat_1',
      status: 'ACTIVE',
    })
    expect(result.pagination).toEqual({ page: 2, limit: 5, total: 11, totalPages: 3 })
  })
})

describe('productService retrieval and updates', () => {
  it('returns details with history and 404 for missing products', async () => {
    await expect(productService.getById(product.id)).resolves.toEqual(product)
    mockFindById.mockResolvedValue(null)
    await expect(productService.getById('missing')).rejects.toMatchObject({ statusCode: 404 })
  })

  it('records a changed price and preserves unchanged-price history', async () => {
    const changed = { ...product, sellingPrice: new Prisma.Decimal('125.00') }
    mockFindById.mockResolvedValueOnce(product).mockResolvedValueOnce(changed)
    mockUpdate.mockResolvedValue(changed)
    await productService.update(product.id, { sellingPrice: 125 }, 'manager_1')
    expect(mockCreatePriceHistory).toHaveBeenCalledWith(
      expect.objectContaining({
        previousPrice: product.sellingPrice,
        newPrice: changed.sellingPrice,
        changedBy: 'manager_1',
      }),
      tx,
    )

    vi.clearAllMocks()
    mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
      work(tx),
    )
    mockFindById.mockResolvedValueOnce(changed).mockResolvedValueOnce(changed)
    mockUpdate.mockResolvedValue(changed)
    await productService.update(product.id, { sellingPrice: 125 }, 'manager_1')
    expect(mockCreatePriceHistory).not.toHaveBeenCalled()
  })

  it('validates merged bag unit data and updates only the Product status', async () => {
    await expect(
      productService.update(product.id, { unit: 'BAG' }, 'manager_1'),
    ).rejects.toMatchObject({ statusCode: 400 })

    await productService.updateStatus(product.id, 'INACTIVE')
    expect(mockUpdate).toHaveBeenCalledWith(product.id, { status: 'INACTIVE' }, tx)
  })

  it('blocks Product unit changes while stock is non-zero or an adjustment is pending', async () => {
    mockFindStockBalance.mockResolvedValue({
      quantity: new Prisma.Decimal('1'),
    })
    await expect(
      productService.update(product.id, { unit: 'KG' }, 'manager_1'),
    ).rejects.toMatchObject({ statusCode: 409 })

    mockFindStockBalance.mockResolvedValue(null)
    mockCountPendingAdjustments.mockResolvedValue(1)
    await expect(
      productService.update(product.id, { unit: 'KG' }, 'manager_1'),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('propagates history failures so the Product update can roll back', async () => {
    const changed = { ...product, sellingPrice: new Prisma.Decimal('125.00') }
    mockFindById.mockResolvedValueOnce(product)
    mockUpdate.mockResolvedValue(changed)
    mockCreatePriceHistory.mockRejectedValue(new Error('history write failed'))
    await expect(
      productService.update(product.id, { sellingPrice: 125 }, 'manager_1'),
    ).rejects.toThrow('history write failed')
    expect(mockTransaction).toHaveBeenCalledTimes(1)
  })

  it('lists prices only for existing Products', async () => {
    mockFindPriceHistory.mockResolvedValue([{ id: 'history_1' }])
    await expect(productService.listPrices(product.id)).resolves.toEqual([
      { id: 'history_1' },
    ])
    expect(mockFindPriceHistory).toHaveBeenCalledWith(product.id)
  })
})
