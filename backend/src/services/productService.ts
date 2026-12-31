import { Prisma } from '@prisma/client'
import { createError } from '../middleware/error'
import { productRepository } from '../repositories/productRepository'
import type { ProductWithPriceHistory } from '../repositories/productRepository'
import type {
  CreateProductInput,
  ListProductsQuery,
  ProductStatusValue,
  UpdateProductInput,
} from '../validators/product'

export interface ProductListResult {
  products: Awaited<ReturnType<typeof productRepository.findMany>>['items']
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

function rethrowPrismaError(error: unknown): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code
    if (code === 'P2002') {
      throw createError('Product code already exists', 409)
    }
    if (code === 'P2025') {
      throw createError('Product not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Price history user was not found', 404)
    }
  }
  throw error
}

function validateMeasurement(unit: string, bagWeightKg: number | null | undefined): void {
  if (unit === 'BAG' && (bagWeightKg === undefined || bagWeightKg === null || bagWeightKg <= 0)) {
    throw createError('Bag weight must be a positive number for bag products', 400)
  }
  if (unit !== 'BAG' && bagWeightKg !== undefined && bagWeightKg !== null) {
    throw createError('Bag weight is only valid for bag products', 400)
  }
}

function validateNonnegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw createError(`${label} must be zero or greater`, 400)
  }
}

function decimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value.toString())
}

export const productService = {
  async register(input: CreateProductInput, changedBy: string): Promise<ProductWithPriceHistory> {
    validateMeasurement(input.unit, input.bagWeightKg)
    validateNonnegative(input.minimumStock, 'Minimum stock')
    validateNonnegative(input.sellingPrice, 'Selling price')

    try {
      return await productRepository.transaction(async (tx) => {
        const category = await tx.productCategory.findUnique({
          where: { id: input.categoryId },
        })
        if (!category) throw createError('Category not found', 404)
        if (!category.isActive) {
          throw createError('Cannot create a product in an inactive category', 400)
        }

        const product = await productRepository.create(
          {
            code: input.code.trim(),
            name: input.name.trim(),
            category: { connect: { id: input.categoryId } },
            description: input.description?.trim() || null,
            unit: input.unit,
            bagWeightKg: input.bagWeightKg === undefined ? null : decimal(input.bagWeightKg),
            minimumStock: decimal(input.minimumStock),
            sellingPrice: decimal(input.sellingPrice),
          },
          tx,
        )
        await productRepository.createPriceHistory(
          {
            productId: product.id,
            previousPrice: null,
            newPrice: decimal(input.sellingPrice),
            effectiveDate: new Date(),
            changedBy,
          },
          tx,
        )
        const created = await productRepository.findById(product.id, tx)
        if (!created) throw createError('Product not found after registration', 500)
        return created
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async list(query: ListProductsQuery): Promise<ProductListResult> {
    const { items, total } = await productRepository.findMany({
      page: query.page,
      limit: query.limit,
      search: query.search,
      categoryId: query.categoryId,
      status: query.status,
    })
    return {
      products: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string): Promise<ProductWithPriceHistory> {
    const product = await productRepository.findById(id)
    if (!product) throw createError('Product not found', 404)
    return product
  },

  async listPrices(id: string) {
    const product = await productRepository.findById(id)
    if (!product) throw createError('Product not found', 404)
    return productRepository.findPriceHistory(id)
  },

  async update(
    id: string,
    input: UpdateProductInput,
    changedBy: string,
  ): Promise<ProductWithPriceHistory> {
    try {
      return await productRepository.transaction(async (tx) => {
        const locked = await productRepository.lockForStockOperation(id, tx)
        if (!locked) throw createError('Product not found', 404)
        const existing = await productRepository.findById(id, tx)
        if (!existing) throw createError('Product not found', 404)

        if (input.unit !== undefined && input.unit !== existing.unit) {
          const balance = await productRepository.findStockBalanceByProductId(id, tx)
          const pendingAdjustments = await productRepository.countPendingAdjustments(id, tx)
          if (
            (balance && Number(balance.quantity) > 0) ||
            pendingAdjustments > 0
          ) {
            throw createError(
              'Product unit cannot change while stock is non-zero or an adjustment is pending',
              409,
            )
          }
        }

        const unit = input.unit ?? existing.unit
        const bagWeightKg =
          input.bagWeightKg !== undefined
            ? input.bagWeightKg
            : existing.bagWeightKg === null
              ? null
              : Number(existing.bagWeightKg)
        validateMeasurement(unit, bagWeightKg)

        if (input.categoryId !== undefined && input.categoryId !== existing.categoryId) {
          const category = await tx.productCategory.findUnique({
            where: { id: input.categoryId },
          })
          if (!category) throw createError('Category not found', 404)
          if (!category.isActive) {
            throw createError('Cannot assign a product to an inactive category', 400)
          }
        }

        if (input.minimumStock !== undefined) {
          validateNonnegative(input.minimumStock, 'Minimum stock')
        }
        if (input.sellingPrice !== undefined) {
          validateNonnegative(input.sellingPrice, 'Selling price')
        }

        const priceChanged =
          input.sellingPrice !== undefined &&
          !existing.sellingPrice.equals(decimal(input.sellingPrice))
        const updated = await productRepository.update(
          id,
          {
            ...(input.name !== undefined && { name: input.name.trim() }),
            ...(input.categoryId !== undefined && {
              category: { connect: { id: input.categoryId } },
            }),
            ...(input.description !== undefined && {
              description: input.description?.trim() || null,
            }),
            ...(input.unit !== undefined && { unit: input.unit }),
            ...(input.bagWeightKg !== undefined && {
              bagWeightKg:
                input.bagWeightKg === null ? null : decimal(input.bagWeightKg),
            }),
            ...(input.minimumStock !== undefined && {
              minimumStock: decimal(input.minimumStock),
            }),
            ...(input.sellingPrice !== undefined && {
              sellingPrice: decimal(input.sellingPrice),
            }),
          },
          tx,
        )

        if (priceChanged) {
          await productRepository.createPriceHistory(
            {
              productId: id,
              previousPrice: existing.sellingPrice,
              newPrice: updated.sellingPrice,
              effectiveDate: new Date(),
              changedBy,
            },
            tx,
          )
        }

        const product = await productRepository.findById(id, tx)
        if (!product) throw createError('Product not found after update', 500)
        return product
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async updateStatus(id: string, status: ProductStatusValue): Promise<ProductWithPriceHistory> {
    try {
      await productRepository.transaction(async (tx) => {
        await productRepository.update(id, { status }, tx)
      })
      return this.getById(id)
    } catch (error) {
      rethrowPrismaError(error)
    }
  },
}
