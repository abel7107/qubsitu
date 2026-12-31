import { createError } from '../middleware/error'
import { productCategoryRepository } from '../repositories/productCategoryRepository'
import type { ProductCategory } from '../repositories/productCategoryRepository'
import type {
  CreateProductCategoryInput,
  UpdateProductCategoryInput,
} from '../validators/product-category'

function rethrowPrismaError(error: unknown): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code
    if (code === 'P2002') {
      throw createError('Category name already exists', 409)
    }
    if (code === 'P2025') {
      throw createError('Category not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Related record was not found', 404)
    }
  }
  throw error
}

export const productCategoryService = {
  async create(
    input: CreateProductCategoryInput,
  ): Promise<ProductCategory> {
    try {
      return await productCategoryRepository.transaction(async (tx) => {
        const existing = await productCategoryRepository.findByName(input.name)
        if (existing) {
          throw createError('Category name already exists', 409)
        }
        return productCategoryRepository.create(
          {
            name: input.name.trim(),
            ...(input.description !== undefined && {
              description: input.description?.trim() || null,
            }),
            ...(input.isActive !== undefined && { isActive: input.isActive }),
          },
          tx,
        )
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async list(filters: ProductCategoryListFilters): Promise<{
    items: ProductCategory[]
    total: number
  }> {
    return productCategoryRepository.findMany(filters)
  },

  async getById(id: string): Promise<ProductCategory> {
    const category = await productCategoryRepository.findById(id)
    if (!category) throw createError('Category not found', 404)
    return category
  },

  async update(
    id: string,
    input: UpdateProductCategoryInput,
  ): Promise<ProductCategory> {
    try {
      const existing = await productCategoryRepository.findById(id)
      if (!existing) throw createError('Category not found', 404)

      if (input.name !== undefined) {
        const nameConflict = await productCategoryRepository.countByNameExcludingId(
          input.name.trim(),
          id,
        )
        if (nameConflict > 0) {
          throw createError('Category name already exists', 409)
        }
      }

      return await productCategoryRepository.transaction(async (tx) => {
        return productCategoryRepository.update(
          id,
          {
            ...(input.name !== undefined && { name: input.name.trim() }),
            ...(input.description !== undefined && {
              description: input.description?.trim() || null,
            }),
            ...(input.isActive !== undefined && { isActive: input.isActive }),
          },
          tx,
        )
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async updateStatus(
    id: string,
    isActive: boolean,
  ): Promise<ProductCategory> {
    try {
      const existing = await productCategoryRepository.findById(id)
      if (!existing) throw createError('Category not found', 404)

      return await productCategoryRepository.transaction(async (tx) => {
        return productCategoryRepository.update(id, { isActive }, tx)
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },
}

export interface ProductCategoryListFilters {
  page: number
  limit: number
  search?: string
  isActive?: boolean
}
