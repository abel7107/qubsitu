export type ProductCategory = 'Grain' | 'Seeds' | 'Fertilizers'
export type ProductStatus = 'active' | 'inactive'
export type ProductUnit = 'kg' | 'qt' | 'bag' | 'unit'

export interface PriceHistoryEntry {
  price: number
  effectiveDate: string
}

export interface Product {
  id: string
  code: string
  name: string
  category: ProductCategory
  description?: string
  unit: ProductUnit
  bagWeightKg?: number
  minimumStock: number
  currentStock: number
  averageCost: number
  sellingPrice: number
  priceHistory: PriceHistoryEntry[]
  status: ProductStatus
}
