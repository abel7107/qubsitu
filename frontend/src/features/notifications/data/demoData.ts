import type { NotificationItem } from '../types'

export const initialNotifications: NotificationItem[] = [
  { id: 'n1', title: 'Low Stock Alert', description: 'Urea Fertilizer 50kg has reached its minimum stock level.', category: 'Inventory', date: '27/12/2026', read: false, reference: 'FER-URE-050', module: '/inventory' },
  { id: 'n2', title: 'Expense Approved', description: 'Expense EXP-00012 has been approved by the Manager.', category: 'Expense', date: '27/12/2026', read: false, reference: 'EXP-00012', module: '/expenses' },
  { id: 'n3', title: 'New Sale Recorded', description: 'Sale SAL-00124 completed for Abebe Kebede.', category: 'Sales', date: '27/12/2026', read: true, reference: 'SAL-00124', module: '/sales' },
]
