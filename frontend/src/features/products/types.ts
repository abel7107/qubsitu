export type ProductCategory = 'Grain' | 'Seeds' | 'Fertilizers'
export type ProductStatus = 'active' | 'inactive'
export type ProductUnit = 'kg' | 'qt' | 'bag'

export interface PriceHistoryEntry {
  id?: string
  previousPrice?: number | null
  price: number
  effectiveDate: string
  changedBy?: string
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
  sellingPrice: number
  priceHistory: PriceHistoryEntry[]
  status: ProductStatus
}
