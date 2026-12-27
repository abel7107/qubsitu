export type StockDirection = 'In' | 'Out'
export interface StockInRecord { id: string; reference: string; date: string; product: string; code: string; source: string; sourceRef: string; quantity: number; unit: string; unitCost: number; total: number; recordedBy: string; status: string }
export interface StockOutRecord { id: string; reference: string; date: string; product: string; code: string; type: string; ref: string; quantity: number; unit: string; unitCost: number; total: number; recordedBy: string; status: string }
export interface MovementRecord { id: string; reference: string; date: string; product: string; code: string; type: string; direction: StockDirection; qtyIn: number; qtyOut: number; balance: number; unit: string; unitCost: number; ref: string; recordedBy: string }
