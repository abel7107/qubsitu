export type SaleStatus = 'Draft' | 'Pending Approval' | 'Completed' | 'Cancelled'
export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid'
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Mobile Money' | 'Credit'

export interface SaleItem {
  productId: string
  productName: string
  productCode: string
  quantity: number
  unit: string
  unitPrice: number
  lineTotal: number
}

export interface Payment {
  amount: number
  method: PaymentMethod
  date: string
  reference?: string
  recordedBy: string
}

export interface Sale {
  id: string
  reference: string
  date: string
  customerName: string
  customerType: 'Member' | 'Non-member'
  items: SaleItem[]
  total: number
  payments: Payment[]
  saleStatus: SaleStatus
  paymentStatus: PaymentStatus
  createdBy: string
  dueDate?: string
  cancellationReason?: string
}
