import type { StockInRecord, StockOutRecord, MovementRecord } from '../types'

export const stockIn: StockInRecord[] = [
  { id: 'si1', reference: 'SI-0001', date: '27/12/2026', product: 'Wheat', code: 'GRN-WHT-001', source: 'Farmer Purchase Receipt', sourceRef: 'PUR-00089', quantity: 50, unit: 'qt', unitCost: 2800.00, total: 140000.00, recordedBy: 'Store Manager', status: 'Confirmed' },
  { id: 'si2', reference: 'SI-0002', date: '27/12/2026', product: 'Maize Seed 10kg', code: 'SED-MAZ-010', source: 'Opening Stock', sourceRef: 'OPEN-001', quantity: 25, unit: 'bag', unitCost: 420.00, total: 10500.00, recordedBy: 'Manager', status: 'Approved' },
]

export const stockOut: StockOutRecord[] = [
  { id: 'so1', reference: 'SO-0001', date: '27/12/2026', product: 'Wheat', code: 'GRN-WHT-001', type: 'Completed Customer Sale', ref: 'SAL-00124', quantity: 2, unit: 'qt', unitCost: 2850.50, total: 5701.00, recordedBy: 'Seller', status: 'Confirmed' },
]

export const movements: MovementRecord[] = [
  { id: 'm1', reference: 'MOV-0001', date: '27/12/2026', product: 'Wheat', code: 'GRN-WHT-001', type: 'Farmer Purchase Receipt', direction: 'In', qtyIn: 50, qtyOut: 0, balance: 50, unit: 'qt', unitCost: 2800.00, ref: 'PUR-00089', recordedBy: 'Store Manager' },
  { id: 'm2', reference: 'MOV-0002', date: '27/12/2026', product: 'Wheat', code: 'GRN-WHT-001', type: 'Completed Customer Sale', direction: 'Out', qtyIn: 0, qtyOut: 2, balance: 48, unit: 'qt', unitCost: 2850.50, ref: 'SAL-00124', recordedBy: 'Seller' },
]
