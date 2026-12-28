export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Mobile Money' | 'Credit'
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid'
export type ReceivingStatus = 'Not Received' | 'Pending Confirmation' | 'Partially Received' | 'Received'
export type PurchaseType = 'Farmer' | 'Supplier'

export interface PurchaseItem { productId: string; name: string; code: string; quantity: number; unit: string; unitPrice: number; lineTotal: number }
export interface Payment { amount: number; method: PaymentMethod; date: string; reference?: string; recordedBy: string }
export interface Purchase {
  id: string
  reference: string
  date: string
  type: PurchaseType
  partyName: string
  items: PurchaseItem[]
  total: number
  payments: Payment[]
  paymentStatus: PaymentStatus
  receivingStatus: ReceivingStatus
  receivedQuantity: number
  expectedQuantity: number
  dueDate?: string
  buyer: string
}
