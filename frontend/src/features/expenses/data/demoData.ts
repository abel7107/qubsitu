import type { Expense } from '../types'

export const initialExpenses: Expense[] = [
  { id: 'e1', title: 'Fuel for warehouse truck', category: 'Transportation', amount: 18000, date: '2026-12-20', paymentMethod: 'Cash', description: 'Fuel purchase for deliveries.', createdBy: 'Store Manager', createdDate: '2026-12-20', status: 'Approved', approvals: [{ status: 'Approved', by: 'Manager', date: '2026-12-21' }] },
  { id: 'e2', title: 'Warehouse rent - December', category: 'Warehouse Rent', amount: 45000, date: '2026-12-05', paymentMethod: 'Bank Transfer', description: 'Monthly warehouse rent.', createdBy: 'Store Manager', createdDate: '2026-12-05', status: 'Pending', approvals: [] },
  { id: 'e3', title: 'Office printing and supplies', category: 'Office Expenses', amount: 3200, date: '2026-12-18', paymentMethod: 'Mobile Money', description: 'Printers and stationery.', createdBy: 'Finance Officer', createdDate: '2026-12-18', status: 'Rejected', approvals: [{ status: 'Rejected', by: 'Manager', date: '2026-12-19', note: 'Missing receipt' }] },
  { id: 'e4', title: 'Warehouse equipment maintenance', category: 'Maintenance', amount: 12000, date: '2026-12-22', paymentMethod: 'Bank Transfer', description: 'Forklift maintenance.', createdBy: 'Manager', createdDate: '2026-12-22', status: 'Pending', approvals: [] },
]
