export type SellerSource = 'REGISTERED_PARTY' | 'UNREGISTERED_SELLER'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY'
export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'
export type ReceivingStatus = 'NOT_RECEIVED' | 'PARTIALLY_RECEIVED' | 'RECEIVED'

export interface PurchaseEmployee {
  id: string
  employeeNumber: string
  fullName: string
}

export interface PurchaseItem {
  id: string
  productId: string
  productNameSnapshot: string
  productCodeSnapshot: string
  quantityOrdered: number
  quantityReceived: number
  quantityReturned: number
  purchaseUnit: 'KG' | 'QT' | 'BAG'
  unitCost: number
  lineTotal: number
  receiptItems: Array<{
    id: string
    quantityReceived: number
    stockMovement: { id: string; reference: string; movementDate: string } | null
  }>
  returnItems: Array<{
    id: string
    quantity: number
    lineTotal: number
    stockMovement: { id: string; reference: string; movementDate: string } | null
  }>
}

export interface PurchasePayment {
  id: string
  amount: number
  paymentMethod: PaymentMethod
  paymentDate: string
  reference: string | null
  notes: string | null
  recordedBy: PurchaseEmployee
  createdAt: string
}

export interface PurchaseReceipt {
  id: string
  receiptReference: string
  receiptDate: string
  notes: string | null
  idempotencyKey: string
  items: Array<{ id: string; purchaseItemId: string; quantityReceived: number; stockMovementId: string | null }>
  createdAt: string
}

export interface PurchaseReturn {
  id: string
  reference: string
  reason: string
  notes: string | null
  returnDate: string
  totalReturnValue: number
  idempotencyKey: string
  createdBy: PurchaseEmployee
  items: Array<{ id: string; purchaseItemId: string; quantity: number; unitCostSnapshot: number; lineTotal: number; stockMovementId: string | null }>
  createdAt: string
}

export interface Purchase {
  id: string
  reference: string
  partyId: string | null
  sellerNameSnapshot: string
  sellerSource: SellerSource
  sellerPhoneSnapshot: string | null
  sellerAddressSnapshot: string | null
  purchaseDate: string
  expectedDeliveryDate: string | null
  notes: string | null
  subtotal: number
  total: number
  paymentStatus: PaymentStatus
  receivingStatus: ReceivingStatus
  createdBy: PurchaseEmployee
  createdAt: string
  updatedAt: string
  party: { id: string; type: string; name: string; phone: string; address: string; status: string } | null
  items: PurchaseItem[]
  payments: PurchasePayment[]
  receipts: PurchaseReceipt[]
  returns: PurchaseReturn[]
}
