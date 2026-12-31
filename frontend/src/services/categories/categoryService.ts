import { apiClient } from '../api/client'

interface CategoryResponse {
  id: string
  name: string
  description: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface CategoryEnvelope {
  success: boolean
  data: { category: CategoryResponse }
}

interface CategoryListEnvelope {
  success: boolean
  data: {
    items: CategoryResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

export interface ProductCategory {
  id: string
  name: string
  description: string | null
  isActive: boolean
}

export interface CategoryListParams {
  page: number
  limit: number
  search?: string
  isActive?: boolean
}

export interface CategoryListResult {
  items: ProductCategory[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateCategoryInput {
  name: string
  description?: string
  isActive?: boolean
}

export interface UpdateCategoryInput {
  name?: string
  description?: string | null
  isActive?: boolean
}

function mapCategory(category: CategoryResponse): ProductCategory {
  return {
    id: category.id,
    name: category.name,
    description: category.description,
    isActive: category.isActive,
  }
}

function toApiInput(input: CreateCategoryInput | UpdateCategoryInput) {
  const data: Record<string, unknown> = {}
  if ('name' in input && input.name !== undefined) data.name = input.name.trim()
  if ('description' in input && input.description !== undefined) {
    data.description = input.description?.trim() || null
  }
  if ('isActive' in input && input.isActive !== undefined) {
    data.isActive = input.isActive
  }
  return data
}

export const categoryService = {
  async list(
    params: CategoryListParams,
  ): Promise<CategoryListResult> {
    const query = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
    })
    if (params.search?.trim()) query.set('search', params.search.trim())
    if (params.isActive !== undefined) query.set('isActive', String(params.isActive))

    const { data } = await apiClient.get<CategoryListEnvelope>(
      `/product-categories?${query.toString()}`,
    )
    return {
      items: data.items.map(mapCategory),
      pagination: data.pagination,
    }
  },

  async getById(id: string): Promise<ProductCategory> {
    const { data } = await apiClient.get<CategoryEnvelope>(
      `/product-categories/${encodeURIComponent(id)}`,
    )
    return mapCategory(data.category)
  },

  async create(input: CreateCategoryInput): Promise<ProductCategory> {
    const { data } = await apiClient.post<CategoryEnvelope>(
      '/product-categories',
      toApiInput(input),
    )
    return mapCategory(data.category)
  },

  async update(id: string, input: UpdateCategoryInput): Promise<ProductCategory> {
    const { data } = await apiClient.patch<CategoryEnvelope>(
      `/product-categories/${encodeURIComponent(id)}`,
      toApiInput(input),
    )
    return mapCategory(data.category)
  },

  async updateStatus(id: string, isActive: boolean): Promise<ProductCategory> {
    const { data } = await apiClient.patch<CategoryEnvelope>(
      `/product-categories/${encodeURIComponent(id)}/status`,
      { isActive },
    )
    return mapCategory(data.category)
  },
}
