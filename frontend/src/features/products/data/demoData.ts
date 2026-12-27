import type { Product } from '../types'

export const products: Product[] = [
  { id: 'p1', code: 'GRN-WHT-001', name: 'Wheat', category: 'Grain', unit: 'qt', bagWeightKg: 100, minimumStock: 10, currentStock: 45, averageCost: 2850.50, sellingPrice: 3100.00, priceHistory: [{ price: 3000.00, effectiveDate: '2026-01-01' }, { price: 3100.00, effectiveDate: '2026-06-01' }], status: 'active' },
  { id: 'p2', code: 'GRN-MAZ-001', name: 'Maize', category: 'Grain', unit: 'qt', minimumStock: 8, currentStock: 30, averageCost: 2200.00, sellingPrice: 2450.00, priceHistory: [{ price: 2450.00, effectiveDate: '2026-01-01' }], status: 'active' },
  { id: 'p3', code: 'GRN-TEF-001', name: 'Teff', category: 'Grain', unit: 'qt', minimumStock: 5, currentStock: 12, averageCost: 6200.00, sellingPrice: 6800.00, priceHistory: [{ price: 6800.00, effectiveDate: '2026-01-01' }], status: 'active' },
  { id: 'p4', code: 'SED-MAZ-010', name: 'Maize Seed 10kg', category: 'Seeds', unit: 'bag', bagWeightKg: 10, minimumStock: 25, currentStock: 8, averageCost: 420.00, sellingPrice: 500.00, priceHistory: [{ price: 500.00, effectiveDate: '2026-01-01' }], status: 'active' },
  { id: 'p5', code: 'FER-URE-050', name: 'Urea Fertilizer 50kg', category: 'Fertilizers', unit: 'bag', bagWeightKg: 50, minimumStock: 30, currentStock: 12, averageCost: 1850.00, sellingPrice: 2100.00, priceHistory: [{ price: 2100.00, effectiveDate: '2026-01-01' }], status: 'active' },
]
