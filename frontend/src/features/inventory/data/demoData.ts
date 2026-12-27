import type { InventoryItem, Movement, Adjustment } from '../types'

export const inventory: InventoryItem[] = [
  { productId: 'p1', code: 'GRN-WHT-001', name: 'Wheat', category: 'Grain', unit: 'qt', currentStock: 45, minimumStock: 10, averageCost: 2850.50 },
  { productId: 'p2', code: 'GRN-MAZ-001', name: 'Maize', category: 'Grain', unit: 'qt', currentStock: 30, minimumStock: 8, averageCost: 2200.00 },
  { productId: 'p4', code: 'SED-MAZ-010', name: 'Maize Seed 10kg', category: 'Seeds', unit: 'bag', currentStock: 8, minimumStock: 25, averageCost: 420.00 },
  { productId: 'p5', code: 'FER-URE-050', name: 'Urea Fertilizer 50kg', category: 'Fertilizers', unit: 'bag', currentStock: 12, minimumStock: 30, averageCost: 1850.00 },
]

export const movements: Movement[] = [
  { id: 'm1', reference: 'MOV-0001', date: '27/12/2026', type: 'Opening Stock', quantityAdded: 50, quantityRemoved: 0, balance: 50, unitCost: 2800.00, referenceDoc: 'OPEN-001', recordedBy: 'Manager' },
  { id: 'm2', reference: 'MOV-0002', date: '27/12/2026', type: 'Sale', quantityAdded: 0, quantityRemoved: 5, balance: 45, unitCost: 2850.50, referenceDoc: 'SAL-00124', recordedBy: 'Seller' },
]

export const adjustments: Adjustment[] = [
  { id: 'a1', reference: 'ADJ-00001', product: 'Maize Seed 10kg', direction: 'Decrease', quantity: 2, reason: 'Damaged', status: 'Pending', requestedBy: 'Store Manager' },
  { id: 'a2', reference: 'ADJ-00002', product: 'Urea Fertilizer 50kg', direction: 'Increase', quantity: 5, reason: 'Count correction', status: 'Approved', requestedBy: 'Store Manager', approvedBy: 'Manager' },
]
