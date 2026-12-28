export type NotificationCategory = 'Inventory' | 'Sales' | 'Purchasing' | 'Expense' | 'Payment' | 'Employee'
export interface NotificationItem { id: string; title: string; description: string; category: NotificationCategory; date: string; read: boolean; reference?: string; module?: string }
