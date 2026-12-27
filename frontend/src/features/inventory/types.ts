export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock'
export type MovementType = 'Opening Stock' | 'Farmer Purchase Receipt' | 'Supplier Purchase Receipt' | 'Sale' | 'Customer Return' | 'Stock Adjustment Increase' | 'Stock Adjustment Decrease' | 'Damaged Stock' | 'Stock Disposal'
export type AdjustmentStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'

export interface InventoryItem {
  productId: string
  code: string
  name: string
  category: string
  unit: string
  currentStock: number
  minimumStock: number
  averageCost: number
}

export interface Movement {
  id: string
  reference: string
  date: string
  type: MovementType
  quantityAdded: number
  quantityRemoved: number
  balance: number
  unitCost: number
  referenceDoc: string
  recordedBy: string
}

export interface Adjustment {
  id: string
  reference: string
  product: string
  direction: 'Increase' | 'Decrease'
  quantity: number
  reason: string
  status: AdjustmentStatus
  requestedBy: string
  approvedBy?: string
}
