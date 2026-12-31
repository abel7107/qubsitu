import { apiClient } from '../api/client'
import type {
  PriceHistoryEntry,
  Product,
  ProductCategory,
  ProductStatus,
  ProductUnit,
} from '../../features/products/types'

interface ProductResponse {
  id: string
  code: string
  name: string
  category: 'GRAIN' | 'SEEDS' | 'FERTILIZERS'
  description: string | null
  unit: 'KG' | 'QT' | 'BAG'
  bagWeightKg: number | string | null
  minimumStock: number | string
  sellingPrice: number | string
  status: 'ACTIVE' | 'INACTIVE'
  priceHistory?: ProductPriceResponse[]
}

interface ProductPriceResponse {
  id: string
  previousPrice: number | string | null
  newPrice: number | string
  effectiveDate: string
  changedBy: string
}

interface ProductEnvelope {
  success: boolean
  data: { product: ProductResponse }
}

interface ProductListEnvelope {
  success: boolean
  data: {
    products: ProductResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

interface ProductPricesEnvelope {
  success: boolean
  data: { prices: ProductPriceResponse[] }
}

export interface ProductListParams {
  page: number
  limit: number
  search?: string
  category?: ProductCategory
  status?: ProductStatus
}

export interface ProductListResult {
  products: Product[]
  pagination: ProductListEnvelope['data']['pagination']
}

export interface CreateProductInput {
  code: string
  name: string
  category: ProductCategory
  description?: string
  unit: ProductUnit
  bagWeightKg?: number
  minimumStock: number
  sellingPrice: number
}

export type UpdateProductInput = Partial<
  Omit<CreateProductInput, 'code' | 'bagWeightKg'>
> & {
  description?: string | null
  bagWeightKg?: number | null
}

const categoryToApi: Record<ProductCategory, ProductResponse['category']> = {
  Grain: 'GRAIN',
  Seeds: 'SEEDS',
  Fertilizers: 'FERTILIZERS',
}

const categoryFromApi: Record<ProductResponse['category'], ProductCategory> = {
  GRAIN: 'Grain',
  SEEDS: 'Seeds',
  FERTILIZERS: 'Fertilizers',
}

const unitToApi: Record<ProductUnit, ProductResponse['unit']> = {
  kg: 'KG',
  qt: 'QT',
  bag: 'BAG',
}

const unitFromApi: Record<ProductResponse['unit'], ProductUnit> = {
  KG: 'kg',
  QT: 'qt',
  BAG: 'bag',
}

function mapPrice(price: ProductPriceResponse): PriceHistoryEntry {
  return {
    id: price.id,
    previousPrice:
      price.previousPrice === null ? null : Number(price.previousPrice),
    price: Number(price.newPrice),
    effectiveDate: price.effectiveDate.slice(0, 10),
    changedBy: price.changedBy,
  }
}

function mapProduct(product: ProductResponse): Product {
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    category: categoryFromApi[product.category],
    description: product.description ?? undefined,
    unit: unitFromApi[product.unit],
    bagWeightKg:
      product.bagWeightKg === null ? undefined : Number(product.bagWeightKg),
    minimumStock: Number(product.minimumStock),
    sellingPrice: Number(product.sellingPrice),
    status: product.status === 'ACTIVE' ? 'active' : 'inactive',
    priceHistory: product.priceHistory?.map(mapPrice) ?? [],
  }
}

function queryString(params: ProductListParams): string {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.search?.trim()) search.set('search', params.search.trim())
  if (params.category) search.set('category', categoryToApi[params.category])
  if (params.status) {
    search.set('status', params.status === 'active' ? 'ACTIVE' : 'INACTIVE')
  }
  return search.toString()
}

function toApiInput(input: CreateProductInput | UpdateProductInput) {
  return {
    ...('code' in input && input.code !== undefined && { code: input.code.trim() }),
    ...(input.name !== undefined && { name: input.name.trim() }),
    ...(input.category !== undefined && {
      category: categoryToApi[input.category],
    }),
    ...(input.description !== undefined && {
      description: input.description?.trim() || null,
    }),
    ...(input.unit !== undefined && { unit: unitToApi[input.unit] }),
    ...(input.bagWeightKg !== undefined && {
      bagWeightKg: input.bagWeightKg,
    }),
    ...(input.minimumStock !== undefined && {
      minimumStock: input.minimumStock,
    }),
    ...(input.sellingPrice !== undefined && {
      sellingPrice: input.sellingPrice,
    }),
  }
}

export const productService = {
  async list(params: ProductListParams): Promise<ProductListResult> {
    const { data } = await apiClient.get<ProductListEnvelope>(
      `/products?${queryString(params)}`,
    )
    return {
      products: data.products.map(mapProduct),
      pagination: data.pagination,
    }
  },

  async getById(id: string): Promise<Product> {
    const { data } = await apiClient.get<ProductEnvelope>(
      `/products/${encodeURIComponent(id)}`,
    )
    return mapProduct(data.product)
  },

  async listPrices(id: string): Promise<PriceHistoryEntry[]> {
    const { data } = await apiClient.get<ProductPricesEnvelope>(
      `/products/${encodeURIComponent(id)}/prices`,
    )
    return data.prices.map(mapPrice)
  },

  async create(input: CreateProductInput): Promise<Product> {
    const { data } = await apiClient.post<ProductEnvelope>(
      '/products',
      toApiInput(input),
    )
    return mapProduct(data.product)
  },

  async update(id: string, input: UpdateProductInput): Promise<Product> {
    const { data } = await apiClient.patch<ProductEnvelope>(
      `/products/${encodeURIComponent(id)}`,
      toApiInput(input),
    )
    return mapProduct(data.product)
  },

  async updateStatus(id: string, status: ProductStatus): Promise<Product> {
    const { data } = await apiClient.patch<ProductEnvelope>(
      `/products/${encodeURIComponent(id)}/status`,
      { status: status === 'active' ? 'ACTIVE' : 'INACTIVE' },
    )
    return mapProduct(data.product)
  },
}
