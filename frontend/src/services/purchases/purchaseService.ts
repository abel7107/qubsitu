import { apiClient } from '../api/client'
import type { Purchase, PaymentMethod, PaymentStatus, ReceivingStatus, SellerSource } from '../../features/purchases/types'

interface PurchaseResponse extends Omit<Purchase, 'subtotal' | 'total' | 'items' | 'payments' | 'receipts' | 'returns'> {
  subtotal: number | string
  total: number | string
  items: Array<Omit<Purchase['items'][number], 'quantityOrdered' | 'quantityReceived' | 'quantityReturned' | 'unitCost' | 'lineTotal' | 'receiptItems' | 'returnItems'> & {
    quantityOrdered: number | string
    quantityReceived: number | string
    quantityReturned: number | string
    unitCost: number | string
    lineTotal: number | string
    receiptItems: Array<{ id: string; quantityReceived: number | string; stockMovement: { id: string; reference: string; movementDate: string } | null }>
    returnItems: Array<{ id: string; quantity: number | string; lineTotal: number | string; stockMovement: { id: string; reference: string; movementDate: string } | null }>
  }>
  payments: Array<Omit<Purchase['payments'][number], 'amount'> & { amount: number | string }>
  receipts: Array<Omit<Purchase['receipts'][number], 'items'> & { items: Array<Omit<Purchase['receipts'][number]['items'][number], 'quantityReceived'> & { quantityReceived: number | string }> }>
  returns: Array<Omit<Purchase['returns'][number], 'totalReturnValue' | 'items'> & { totalReturnValue: number | string; items: Array<Omit<Purchase['returns'][number]['items'][number], 'quantity' | 'unitCostSnapshot' | 'lineTotal'> & { quantity: number | string; unitCostSnapshot: number | string; lineTotal: number | string }> }>
}

interface PurchaseEnvelope { success: boolean; data: { purchase: PurchaseResponse } }
interface PurchaseListEnvelope { success: boolean; data: { items: PurchaseResponse[]; pagination: { page: number; limit: number; total: number; totalPages: number } } }

export interface CreatePurchaseInput {
  sellerSource: SellerSource
  partyId?: string
  sellerName?: string
  sellerPhone?: string
  sellerAddress?: string
  purchaseDate: string
  expectedDeliveryDate?: string
  notes?: string
  items: Array<{ productId: string; quantityOrdered: number; purchaseUnit: 'KG' | 'QT' | 'BAG'; unitCost: number }>
}

export interface PurchaseListParams {
  page: number
  limit: number
  search?: string
  sellerSource?: SellerSource
  paymentStatus?: PaymentStatus
  receivingStatus?: ReceivingStatus
  fromDate?: string
  toDate?: string
}

function mapPurchase(purchase: PurchaseResponse): Purchase {
  return {
    ...purchase,
    subtotal: Number(purchase.subtotal),
    total: Number(purchase.total),
    items: purchase.items.map((item) => ({
      ...item,
      quantityOrdered: Number(item.quantityOrdered),
      quantityReceived: Number(item.quantityReceived),
      quantityReturned: Number(item.quantityReturned),
      unitCost: Number(item.unitCost),
      lineTotal: Number(item.lineTotal),
      receiptItems: item.receiptItems.map((receipt) => ({ ...receipt, quantityReceived: Number(receipt.quantityReceived) })),
      returnItems: item.returnItems.map((ret) => ({ ...ret, quantity: Number(ret.quantity), lineTotal: Number(ret.lineTotal) })),
    })),
    payments: purchase.payments.map((payment) => ({ ...payment, amount: Number(payment.amount) })),
    receipts: purchase.receipts.map((receipt) => ({
      ...receipt,
      items: receipt.items.map((item) => ({ ...item, quantityReceived: Number(item.quantityReceived) })),
    })),
    returns: purchase.returns.map((ret) => ({
      ...ret,
      totalReturnValue: Number(ret.totalReturnValue),
      items: ret.items.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        unitCostSnapshot: Number(item.unitCostSnapshot),
        lineTotal: Number(item.lineTotal),
      })),
    })),
  }
}

function queryString(params: PurchaseListParams): string {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
  Object.entries(params).forEach(([key, value]) => {
    if (key !== 'page' && key !== 'limit' && value !== undefined && value !== '') query.set(key, String(value))
  })
  return query.toString()
}

export const purchaseService = {
  async create(input: CreatePurchaseInput): Promise<Purchase> {
    const envelope = await apiClient.post<PurchaseEnvelope>('/purchases', input)
    return mapPurchase(envelope.data.purchase)
  },
  async list(params: PurchaseListParams): Promise<{ items: Purchase[]; pagination: PurchaseListEnvelope['data']['pagination'] }> {
    const envelope = await apiClient.get<PurchaseListEnvelope>(`/purchases?${queryString(params)}`)
    return { items: envelope.data.items.map(mapPurchase), pagination: envelope.data.pagination }
  },
  async getById(id: string): Promise<Purchase> {
    const envelope = await apiClient.get<PurchaseEnvelope>(`/purchases/${encodeURIComponent(id)}`)
    return mapPurchase(envelope.data.purchase)
  },
  async receive(id: string, input: { receiptDate?: string; notes?: string; idempotencyKey: string; items: Array<{ purchaseItemId: string; quantityReceived: number }> }): Promise<Purchase> {
    const envelope = await apiClient.post<PurchaseEnvelope>(`/purchases/${encodeURIComponent(id)}/receive`, input)
    return mapPurchase(envelope.data.purchase)
  },
  async addPayment(id: string, input: { amount: number; paymentMethod: PaymentMethod; paymentDate: string; reference?: string; notes?: string }): Promise<Purchase> {
    const envelope = await apiClient.post<PurchaseEnvelope>(`/purchases/${encodeURIComponent(id)}/payments`, input)
    return mapPurchase(envelope.data.purchase)
  },
  async createReturn(id: string, input: { reason: string; notes?: string; returnDate?: string; idempotencyKey: string; items: Array<{ purchaseItemId: string; quantity: number }> }): Promise<Purchase> {
    const envelope = await apiClient.post<PurchaseEnvelope>(`/purchases/${encodeURIComponent(id)}/returns`, input)
    return mapPurchase(envelope.data.purchase)
  },
}
