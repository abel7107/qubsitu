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
  categoryId: string
  categoryName: string
  description?: string
  unit: ProductUnit
  bagWeightKg?: number
  minimumStock: number
  sellingPrice: number
  priceHistory: PriceHistoryEntry[]
  status: ProductStatus
}
