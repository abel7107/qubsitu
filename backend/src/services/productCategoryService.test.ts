import { beforeEach, describe, expect, it, vi } from 'vitest'
import { productCategoryRepository } from '../repositories/productCategoryRepository'
import { productCategoryService } from './productCategoryService'
import type {
  CreateProductCategoryInput,
  UpdateProductCategoryInput,
} from '../validators/product-category'

vi.mock('../repositories/productCategoryRepository', () => ({
  productCategoryRepository: {
    transaction: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    findByName: vi.fn(),
    countByNameExcludingId: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockTransaction = productCategoryRepository.transaction as unknown as MockFn
const mockCreate = productCategoryRepository.create as unknown as MockFn
const mockFindById = productCategoryRepository.findById as unknown as MockFn
const mockFindByName = productCategoryRepository.findByName as unknown as MockFn
const mockCountByNameExcludingId = productCategoryRepository.countByNameExcludingId as unknown as MockFn
const mockFindMany = productCategoryRepository.findMany as unknown as MockFn
const mockUpdate = productCategoryRepository.update as unknown as MockFn

const tx = {}

const category = {
  id: 'cat_1',
  name: 'Grain',
  description: 'Cereal grains',
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}

const createInput: CreateProductCategoryInput = {
  name: 'Grain',
  description: 'Cereal grains',
  isActive: true,
}

beforeEach(() => {
  vi.clearAllMocks()
  mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
    work(tx),
  )
  mockCreate.mockResolvedValue(category)
  mockFindById.mockResolvedValue(category)
  mockFindByName.mockResolvedValue(null)
  mockCountByNameExcludingId.mockResolvedValue(0)
  mockFindMany.mockResolvedValue({ items: [category], total: 1 })
  mockUpdate.mockResolvedValue(category)
})

describe('productCategoryService creation', () => {
  it('creates a category in a transaction', async () => {
    await expect(productCategoryService.create(createInput)).resolves.toEqual(
      category,
    )
    expect(mockTransaction).toHaveBeenCalledTimes(1)
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Grain',
        description: 'Cereal grains',
        isActive: true,
      }),
      tx,
    )
  })

  it('rejects duplicate category names', async () => {
    mockFindByName.mockResolvedValue(category)
    await expect(productCategoryService.create(createInput)).rejects.toMatchObject(
      { statusCode: 409 },
    )
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('trims name and description', async () => {
    await productCategoryService.create({
      ...createInput,
      name: '  Grain  ',
      description: '  Cereal grains  ',
    })
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Grain',
        description: 'Cereal grains',
      }),
      tx,
    )
  })
})

describe('productCategoryService listing', () => {
  it('lists categories with filters', async () => {
    const result = await productCategoryService.list({
      page: 1,
      limit: 20,
      search: 'Grain',
      isActive: true,
    })
    expect(mockFindMany).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      search: 'Grain',
      isActive: true,
    })
    expect(result.total).toBe(1)
  })
})

describe('productCategoryService retrieval', () => {
  it('returns category by id or 404', async () => {
    await expect(productCategoryService.getById('cat_1')).resolves.toEqual(
      category,
    )
    mockFindById.mockResolvedValue(null)
    await expect(productCategoryService.getById('missing')).rejects.toMatchObject(
      { statusCode: 404 },
    )
  })
})

describe('productCategoryService updates', () => {
  const updateInput: UpdateProductCategoryInput = {
    name: 'Grain Cereals',
    description: 'Updated description',
    isActive: false,
  }

  it('updates a category', async () => {
    mockCountByNameExcludingId.mockResolvedValue(0)
    await expect(
      productCategoryService.update('cat_1', updateInput),
    ).resolves.toEqual(category)
    expect(mockUpdate).toHaveBeenCalledWith(
      'cat_1',
      expect.objectContaining({
        name: 'Grain Cereals',
        description: 'Updated description',
        isActive: false,
      }),
      tx,
    )
  })

  it('rejects duplicate name on update', async () => {
    mockCountByNameExcludingId.mockResolvedValue(1)
    await expect(
      productCategoryService.update('cat_1', { name: 'Duplicate' }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('returns 404 for missing category', async () => {
    mockFindById.mockResolvedValue(null)
    await expect(
      productCategoryService.update('missing', { name: 'X' }),
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('productCategoryService status toggling', () => {
  it('activates and deactivates a category', async () => {
    await expect(
      productCategoryService.updateStatus('cat_1', false),
    ).resolves.toEqual(category)
    expect(mockUpdate).toHaveBeenCalledWith('cat_1', { isActive: false }, tx)

    await expect(
      productCategoryService.updateStatus('cat_1', true),
    ).resolves.toEqual(category)
    expect(mockUpdate).toHaveBeenCalledWith('cat_1', { isActive: true }, tx)
  })

  it('returns 404 for missing category on status toggle', async () => {
    mockFindById.mockResolvedValue(null)
    await expect(
      productCategoryService.updateStatus('missing', true),
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})
