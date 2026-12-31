import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { prisma, connectDb, disconnectDb } from '../config/db'
import { productRepository } from '../repositories/productRepository'
import { productService } from '../services/productService'

const createdProductIds: string[] = []
let employeeId = ''
let managerId = ''
let sequence = 0
const runSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

function nextSequence(): string {
  sequence += 1
  return String(sequence).padStart(4, '0')
}

function productInput(
  value: string,
  overrides: Partial<Parameters<typeof productService.register>[0]> = {},
) {
  return {
    code: `INT-${runSuffix}-${value}`,
    name: `INT Product ${runSuffix}-${value}`,
    categoryId: grainCategoryId,
    unit: 'KG' as const,
    minimumStock: 2,
    sellingPrice: 100,
    ...overrides,
  }
}

let grainCategoryId = ''
let seedsCategoryId = ''

async function registerProduct(
  input: Parameters<typeof productService.register>[0],
) {
  const product = await productService.register(input, managerId)
  createdProductIds.push(product.id)
  return product
}

beforeAll(async () => {
  await connectDb()
  const grain = await prisma.productCategory.create({
    data: { name: 'Grain', description: 'Cereal grains', isActive: true },
  })
  grainCategoryId = grain.id
  const seeds = await prisma.productCategory.create({
    data: { name: 'Seeds', description: 'Planting seeds', isActive: true },
  })
  seedsCategoryId = seeds.id
  const employee = await prisma.employee.create({
    data: {
      employeeNumber: `INT-PRODUCT-${runSuffix}`,
      fullName: 'Product Integration Manager',
    },
  })
  employeeId = employee.id
  const user = await prisma.user.create({
    data: {
      email: `product.manager.${runSuffix}@test.local`,
      passwordHash: 'integration-test-hash',
      role: 'MANAGER',
      employee: { connect: { id: employee.id } },
    },
  })
  managerId = user.id
})

afterEach(async () => {
  vi.restoreAllMocks()
  const productIds = createdProductIds.splice(0)
  if (!productIds.length) return
  await prisma.productPriceHistory.deleteMany({
    where: { productId: { in: productIds } },
  })
  await prisma.product.deleteMany({ where: { id: { in: productIds } } })
})

afterAll(async () => {
  if (managerId) await prisma.user.delete({ where: { id: managerId } })
  if (employeeId) await prisma.employee.delete({ where: { id: employeeId } })
  if (grainCategoryId)
    await prisma.productCategory.delete({ where: { id: grainCategoryId } })
  if (seedsCategoryId)
    await prisma.productCategory.delete({ where: { id: seedsCategoryId } })
  await disconnectDb()
})

describe('Product Management integration (real PostgreSQL)', () => {
  it('creates initial price history and supports bag and organization-free product identity', async () => {
    const product = await registerProduct(
      productInput(nextSequence(), {
        categoryId: seedsCategoryId,
        unit: 'BAG',
        bagWeightKg: 10,
      }),
    )
    expect(product.unit).toBe('BAG')
    expect(product.priceHistory).toHaveLength(1)
    expect(product.priceHistory[0].previousPrice).toBeNull()
    expect(Number(product.priceHistory[0].newPrice)).toBe(100)
    expect(product.priceHistory[0].changedBy).toBe(managerId)
  })

  it('rejects duplicate codes and safely serializes concurrent duplicate creation', async () => {
    const input = productInput(nextSequence())
    await registerProduct(input)
    await expect(
      productService.register(input, managerId),
    ).rejects.toMatchObject({ statusCode: 409 })

    const concurrentInput = productInput(nextSequence())
    const results = await Promise.allSettled([
      productService.register(concurrentInput, managerId),
      productService.register(concurrentInput, managerId),
    ])
    const registered = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(registered).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    if (registered[0].status === 'fulfilled') {
      createdProductIds.push(registered[0].value.id)
    }
    if (rejected[0].status === 'rejected') {
      expect(rejected[0].reason).toMatchObject({ statusCode: 409 })
    }
  })

  it('rejects invalid bag measurements and negative values', async () => {
    const missingWeight = productInput(nextSequence(), { unit: 'BAG' })
    await expect(
      productService.register(missingWeight, managerId),
    ).rejects.toMatchObject({ statusCode: 400 })

    const weightOnKilograms = productInput(nextSequence(), { bagWeightKg: 5 })
    await expect(
      productService.register(weightOnKilograms, managerId),
    ).rejects.toMatchObject({ statusCode: 400 })

    await expect(
      productService.register(productInput(nextSequence(), { minimumStock: -1 }), managerId),
    ).rejects.toThrow()
  })

  it('searches, filters and paginates server-side', async () => {
    const first = await registerProduct(productInput(nextSequence()))
    const second = await registerProduct(
      productInput(
        nextSequence(),
        { categoryId: seedsCategoryId, unit: 'BAG', bagWeightKg: 2 },
      ),
    )
    await productService.updateStatus(second.id, 'INACTIVE')

    const result = await productService.list({
      page: 1,
      limit: 1,
      search: `INT Product ${runSuffix}`,
      categoryId: grainCategoryId,
      status: 'ACTIVE',
    })
    expect(result.products).toHaveLength(1)
    expect(result.products[0].id).toBe(first.id)
    expect(result.pagination).toMatchObject({ page: 1, limit: 1, total: 1 })

    const byCode = await productService.list({
      page: 1,
      limit: 10,
      search: second.code,
      categoryId: seedsCategoryId,
      status: 'INACTIVE',
    })
    expect(byCode.products.map((item) => item.id)).toContain(second.id)
  })

  it('returns details and appends immutable history only when price changes', async () => {
    const product = await registerProduct(productInput(nextSequence()))
    await productService.update(product.id, { name: 'Updated grain' }, managerId)
    await productService.update(product.id, { sellingPrice: 125 }, managerId)
    await productService.update(product.id, { sellingPrice: 125 }, managerId)

    const detail = await productService.getById(product.id)
    expect(detail.name).toBe('Updated grain')
    expect(detail.priceHistory).toHaveLength(2)
    expect(detail.priceHistory.map((entry) => entry.previousPrice)).toContain(null)
    expect(
      detail.priceHistory.some((entry) => Number(entry.previousPrice) === 100),
    ).toBe(true)
    expect(detail.priceHistory.some((entry) => Number(entry.newPrice) === 125)).toBe(true)
    expect((await productService.listPrices(product.id))).toHaveLength(2)
  })

  it('changes status without changing price history and preserves inactive products', async () => {
    const product = await registerProduct(productInput(nextSequence()))
    await productService.updateStatus(product.id, 'INACTIVE')
    const inactive = await productService.getById(product.id)
    expect(inactive.status).toBe('INACTIVE')
    expect(inactive.priceHistory).toHaveLength(1)

    await productService.updateStatus(product.id, 'ACTIVE')
    const active = await productService.getById(product.id)
    expect(active.status).toBe('ACTIVE')
    expect(active.priceHistory).toHaveLength(1)
  })

  it('rolls back product creation if initial price history fails', async () => {
    const input = productInput(nextSequence())
    vi.spyOn(productRepository, 'createPriceHistory').mockRejectedValue(
      new Error('forced history failure'),
    )
    await expect(
      productService.register(input, managerId),
    ).rejects.toThrow('forced history failure')
    expect(await prisma.product.findUnique({ where: { code: input.code } })).toBeNull()
  })

  it('rolls back a product price change if history persistence fails', async () => {
    const product = await registerProduct(productInput(nextSequence()))
    vi.spyOn(productRepository, 'createPriceHistory').mockRejectedValue(
      new Error('forced history failure'),
    )
    await expect(
      productService.update(product.id, { sellingPrice: 150 }, managerId),
    ).rejects.toThrow('forced history failure')
    const unchanged = await prisma.product.findUniqueOrThrow({ where: { id: product.id } })
    expect(Number(unchanged.sellingPrice)).toBe(100)
  })
})
