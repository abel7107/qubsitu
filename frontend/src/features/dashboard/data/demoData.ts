export interface Transaction {
  reference: string
  type: string
  date: string
  party: string
  amount: string
  status: 'Completed' | 'Pending' | 'Cancelled'
}

export const kpis = [
  { label: 'Total Members', value: '1,248' },
  { label: 'Total Customers', value: '3,412' },
  { label: 'Total Suppliers', value: '86' },
  { label: 'Registered Products', value: '1,037' },
  { label: 'Inventory Value (ETB)', value: '4,820,500.00' },
  { label: "Today's Sales (ETB)", value: '186,400.00' },
  { label: "Today's Purchases (ETB)", value: '92,750.00' },
  { label: 'Outstanding Customer Balances (ETB)', value: '612,300.00' },
]

export const lowStock = [
  { name: 'Urea Fertilizer 50kg', sku: 'FER-URE-50', stock: 12, reorder: 30 },
  { name: 'Maize Seed 10kg', sku: 'SED-MAZ-10', stock: 8, reorder: 25 },
  { name: 'Pesticide 1L', sku: 'PES-001', stock: 5, reorder: 15 },
]

export const approvals = [
  { label: 'Expenses', count: 4 },
  { label: 'Stock adjustments', count: 2 },
  { label: 'Product returns', count: 3 },
  { label: 'Transaction corrections', count: 1 },
]

export const recentTransactions: Transaction[] = [
  { reference: 'SAL-00124', type: 'Sale', date: '2026-12-27', party: 'Abebe Kebede', amount: '12,500.00', status: 'Completed' },
  { reference: 'PUR-00089', type: 'Purchase', date: '2026-12-27', party: 'Green Supply Co.', amount: '48,000.00', status: 'Completed' },
  { reference: 'PAY-00312', type: 'Payment', date: '2026-12-26', party: 'Tigist Mekonnen', amount: '6,200.00', status: 'Pending' },
  { reference: 'EXP-00041', type: 'Expense', date: '2026-12-26', party: 'Office', amount: '1,800.00', status: 'Completed' },
]
