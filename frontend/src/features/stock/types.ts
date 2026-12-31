export type StockDirection = 'In' | 'Out'
export interface StockInRecord { id: string; reference: string; date: string; product: string; code: string; source: string; sourceRef: string; quantity: number; unit: string; unitCost: number; total: number; recordedBy: string; status: string }
export interface StockOutRecord { id: string; reference: string; date: string; product: string; code: string; type: string; ref: string; quantity: number; unit: string; unitCost: number; total: number; recordedBy: string; status: string }
export interface MovementRecord { id: string; reference: string; date: string; product: string; code: string; type: string; direction: StockDirection; qtyIn: number; qtyOut: number; balance: number; unit: string; unitCost: number; ref: string; recordedBy: string }

export type StockMovementKind = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT'
export type InventoryStockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
export type StockAdjustmentDirection = 'INCREASE' | 'DECREASE'
export type StockAdjustmentState = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface StockBalance {
  productId: string
  productCode: string
  productName: string
  category: string
  productStatus: 'ACTIVE' | 'INACTIVE'
  unit: string
  quantity: number
  minimumStock: number
  weightedAverageCost: number
  inventoryValue: number
  initialized: boolean
  stockStatus: InventoryStockStatus
}

export interface StockMovement {
  id: string
  reference: string
  productId: string
  productCode: string
  productName: string
  type: StockMovementKind
  quantity: number
  unit: string
  unitCost: number
  totalCost: number
  balanceAfter: number
  source?: string
  sourceReference?: string
  reason?: string
  adjustmentId?: string
  movementDate: string
  recordedBy: {
    id: string
    employeeNumber: string
    fullName: string
  }
}

export interface StockAdjustment {
  id: string
  reference: string
  productId: string
  productCode: string
  productName: string
  direction: StockAdjustmentDirection
  quantity: number
  unit: string
  reason: string
  status: StockAdjustmentState
  requestedAt: string
  decidedAt?: string
  rejectionReason?: string
  requestedBy: {
    id: string
    employeeNumber: string
    fullName: string
  }
  decidedBy?: {
    id: string
    employeeNumber: string
    fullName: string
  }
}

export interface StockPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface StockListResult<T> {
  items: T[]
  pagination: StockPagination
}

export interface StockOperationResult {
  movement: StockMovement
  balance: StockBalance
}
