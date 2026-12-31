import { apiClient } from '../api/client'
import { productService } from '../products/productService'
import type { Product } from '../../features/products/types'
import type {
  StockAdjustment,
  StockAdjustmentDirection,
  StockAdjustmentState,
  StockBalance,
  StockListResult,
  StockMovement,
  StockMovementKind,
  StockOperationResult,
} from '../../features/stock/types'

interface EmployeeResponse {
  id: string
  employeeNumber: string
  fullName: string
}

interface StockBalanceResponse extends Omit<
  StockBalance,
  'quantity' | 'minimumStock' | 'weightedAverageCost' | 'inventoryValue'
> {
  quantity: number | string
  minimumStock: number | string
  weightedAverageCost: number | string
  inventoryValue: number | string
}

interface StockMovementResponse extends Omit<
  StockMovement,
  'quantity' | 'unitCost' | 'totalCost' | 'balanceAfter'
> {
  quantity: number | string
  unitCost: number | string
  totalCost: number | string
  balanceAfter: number | string
  source: string | null
  sourceReference: string | null
  reason: string | null
  adjustmentId: string | null
  recordedBy: EmployeeResponse
}

interface StockAdjustmentResponse extends Omit<
  StockAdjustment,
  'quantity' | 'decidedAt' | 'rejectionReason' | 'decidedBy'
> {
  quantity: number | string
  decidedAt: string | null
  rejectionReason: string | null
  requestedBy: EmployeeResponse
  decidedBy: EmployeeResponse | null
}

interface ListEnvelope<T> {
  success: boolean
  data: {
    items: T[]
    pagination: StockListResult<T>['pagination']
  }
}

interface BalanceEnvelope {
  success: boolean
  data: { balance: StockBalanceResponse }
}

interface MovementEnvelope {
  success: boolean
  data: { movement: StockMovementResponse }
}

interface AdjustmentEnvelope {
  success: boolean
  data: { adjustment: StockAdjustmentResponse }
}

interface OperationEnvelope {
  success: boolean
  data: {
    movement: StockMovementResponse
    balance: StockBalanceResponse
  }
}

interface AdjustmentApprovalEnvelope {
  success: boolean
  data: {
    adjustment: StockAdjustmentResponse
    movement: StockMovementResponse
    balance: StockBalanceResponse
  }
}

export interface StockListParams {
  page: number
  limit: number
  search?: string
}

export interface StockBalanceListParams extends StockListParams {
  category?: string
  stockStatus?: StockBalance['stockStatus']
  productStatus?: 'ACTIVE' | 'INACTIVE'
}

export interface StockMovementListParams extends StockListParams {
  productId?: string
  type?: StockMovementKind
  fromDate?: string
  toDate?: string
}

export interface StockAdjustmentListParams extends StockListParams {
  productId?: string
  status?: StockAdjustmentState
}

export interface StockInInput {
  productId: string
  quantity: number
  unitCost: number
  source: string
  sourceReference?: string
  idempotencyKey: string
}

export interface StockOutInput {
  productId: string
  quantity: number
  source: string
  sourceReference?: string
  idempotencyKey: string
}

export interface CreateStockAdjustmentInput {
  productId: string
  direction: StockAdjustmentDirection
  quantity: number
  reason: string
  idempotencyKey: string
}

function queryString(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') query.set(key, value)
  })
  return query.toString()
}

function mapBalance(balance: StockBalanceResponse): StockBalance {
  return {
    ...balance,
    quantity: Number(balance.quantity),
    minimumStock: Number(balance.minimumStock),
    weightedAverageCost: Number(balance.weightedAverageCost),
    inventoryValue: Number(balance.inventoryValue),
  }
}

function mapMovement(movement: StockMovementResponse): StockMovement {
  return {
    ...movement,
    quantity: Number(movement.quantity),
    unitCost: Number(movement.unitCost),
    totalCost: Number(movement.totalCost),
    balanceAfter: Number(movement.balanceAfter),
    source: movement.source ?? undefined,
    sourceReference: movement.sourceReference ?? undefined,
    reason: movement.reason ?? undefined,
    adjustmentId: movement.adjustmentId ?? undefined,
    movementDate: movement.movementDate.slice(0, 10),
  }
}

function mapAdjustment(adjustment: StockAdjustmentResponse): StockAdjustment {
  return {
    ...adjustment,
    quantity: Number(adjustment.quantity),
    decidedAt: adjustment.decidedAt?.slice(0, 10),
    rejectionReason: adjustment.rejectionReason ?? undefined,
    decidedBy: adjustment.decidedBy ?? undefined,
    requestedAt: adjustment.requestedAt.slice(0, 10),
  }
}

function mapList<TResponse, TResult>(
  envelope: ListEnvelope<TResponse>,
  mapper: (item: TResponse) => TResult,
): StockListResult<TResult> {
  return {
    items: envelope.data.items.map(mapper),
    pagination: envelope.data.pagination,
  }
}

export const stockService = {
  async searchProducts(search: string, activeOnly = true): Promise<Product[]> {
    const result = await productService.list({
      page: 1,
      limit: 100,
      search,
      ...(activeOnly && { status: 'active' as const }),
    })
    return result.products
  },

  async listBalances(params: StockBalanceListParams): Promise<StockListResult<StockBalance>> {
    const query = queryString({
      page: String(params.page),
      limit: String(params.limit),
      search: params.search,
      category: params.category,
      stockStatus: params.stockStatus,
      productStatus: params.productStatus,
    })
    const envelope = await apiClient.get<ListEnvelope<StockBalanceResponse>>(
      `/stock/balances?${query}`,
    )
    return mapList(envelope, mapBalance)
  },

  async getBalance(productId: string): Promise<StockBalance> {
    const { data } = await apiClient.get<BalanceEnvelope>(
      `/stock/balances/${encodeURIComponent(productId)}`,
    )
    return mapBalance(data.balance)
  },

  async stockIn(input: StockInInput): Promise<StockOperationResult> {
    const { data } = await apiClient.post<OperationEnvelope>('/stock/in', input)
    return {
      movement: mapMovement(data.movement),
      balance: mapBalance(data.balance),
    }
  },

  async stockOut(input: StockOutInput): Promise<StockOperationResult> {
    const { data } = await apiClient.post<OperationEnvelope>('/stock/out', input)
    return {
      movement: mapMovement(data.movement),
      balance: mapBalance(data.balance),
    }
  },

  async listMovements(
    params: StockMovementListParams,
  ): Promise<StockListResult<StockMovement>> {
    const query = queryString({
      page: String(params.page),
      limit: String(params.limit),
      search: params.search,
      productId: params.productId,
      type: params.type,
      fromDate: params.fromDate,
      toDate: params.toDate,
    })
    const envelope = await apiClient.get<ListEnvelope<StockMovementResponse>>(
      `/stock/movements?${query}`,
    )
    return mapList(envelope, mapMovement)
  },

  async getMovement(id: string): Promise<StockMovement> {
    const { data } = await apiClient.get<MovementEnvelope>(
      `/stock/movements/${encodeURIComponent(id)}`,
    )
    return mapMovement(data.movement)
  },

  async listAdjustments(
    params: StockAdjustmentListParams,
  ): Promise<StockListResult<StockAdjustment>> {
    const query = queryString({
      page: String(params.page),
      limit: String(params.limit),
      search: params.search,
      productId: params.productId,
      status: params.status,
    })
    const envelope = await apiClient.get<ListEnvelope<StockAdjustmentResponse>>(
      `/stock/adjustments?${query}`,
    )
    return mapList(envelope, mapAdjustment)
  },

  async createAdjustment(
    input: CreateStockAdjustmentInput,
  ): Promise<StockAdjustment> {
    const { data } = await apiClient.post<AdjustmentEnvelope>(
      '/stock/adjustments',
      input,
    )
    return mapAdjustment(data.adjustment)
  },

  async approveAdjustment(id: string): Promise<StockOperationResult> {
    const { data } = await apiClient.patch<AdjustmentApprovalEnvelope>(
      `/stock/adjustments/${encodeURIComponent(id)}/approve`,
      {},
    )
    return {
      movement: mapMovement(data.movement),
      balance: mapBalance(data.balance),
    }
  },

  async rejectAdjustment(id: string, reason: string): Promise<StockAdjustment> {
    const { data } = await apiClient.patch<AdjustmentEnvelope>(
      `/stock/adjustments/${encodeURIComponent(id)}/reject`,
      { reason },
    )
    return mapAdjustment(data.adjustment)
  },
}
