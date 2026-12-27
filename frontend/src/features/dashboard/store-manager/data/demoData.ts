export interface GoodsReceipt { reference: string; party: string; date: string; expectedQty: string; status: string }
export interface LowStockItem { name: string; code: string; available: number; minimum: number; unit: string }
export interface Adjustment { reference: string; product: string; type: string; quantity: string; status: string }
export interface ReturnInspection { reference: string; saleReference: string; product: string; quantity: string; status: string }
export interface Movement { reference: string; product: string; type: string; quantity: string; date: string; status: string }

export const kpis = [
  { label: 'Total Registered Products', value: '1,037' },
  { label: 'Total Available Stock', value: '48,260' },
  { label: 'Low-Stock Products', value: '14' },
  { label: 'Pending Goods Receipts', value: '6' },
  { label: 'Pending Stock Adjustments', value: '5' },
  { label: 'Products Awaiting Return Inspection', value: '3' },
]

export const goodsReceipts: GoodsReceipt[] = [
  { reference: 'PUR-00091', party: 'Green Supply Co.', date: '2026-12-27', expectedQty: '200', status: 'Pending receipt' },
  { reference: 'PUR-00088', party: 'Highland Farmers', date: '2026-12-26', expectedQty: '150', status: 'Partially received' },
]

export const inventoryAlerts: LowStockItem[] = [
  { name: 'Urea Fertilizer 50kg', code: 'FER-URE-50', available: 12, minimum: 30, unit: 'bag' },
  { name: 'Maize Seed 10kg', code: 'SED-MAZ-10', available: 8, minimum: 25, unit: 'bag' },
]

export const adjustments: Adjustment[] = [
  { reference: 'ADJ-00012', product: 'Urea Fertilizer 50kg', type: 'Damage', quantity: '-4', status: 'Pending approval' },
  { reference: 'ADJ-00011', product: 'Pesticide 1L', type: 'Correction', quantity: '+2', status: 'Pending approval' },
]

export const returnInspections: ReturnInspection[] = [
  { reference: 'RET-00007', saleReference: 'SAL-00118', product: 'Maize Seed 10kg', quantity: '3', status: 'Pending inspection' },
]

export const movements: Movement[] = [
  { reference: 'MOV-00421', product: 'Urea Fertilizer 50kg', type: 'Receipt', quantity: '+50', date: '2026-12-27', status: 'Completed' },
  { reference: 'MOV-00420', product: 'Maize Seed 10kg', type: 'Sale', quantity: '-10', date: '2026-12-27', status: 'Completed' },
]
