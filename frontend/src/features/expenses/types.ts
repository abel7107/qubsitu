export type ExpenseStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled'
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Mobile Money'

export interface ExpenseApproval { status: ExpenseStatus; by: string; date: string; note?: string }
export interface Expense {
  id: string
  title: string
  category: string
  amount: number
  date: string
  paymentMethod: PaymentMethod
  description: string
  createdBy: string
  createdDate: string
  status: ExpenseStatus
  approvals: ExpenseApproval[]
  rejectionReason?: string
  receipt?: string
}
