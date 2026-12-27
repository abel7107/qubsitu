import type { Sale } from '../types'

export const sales: Sale[] = [
  {
    id: 's1', reference: 'SAL-00124', date: '27/12/2026', customerName: 'Abebe Kebede', customerType: 'Member',
    items: [{ productId: 'p1', productName: 'Wheat', productCode: 'GRN-WHT-001', quantity: 2, unit: 'qt', unitPrice: 3100.00, lineTotal: 6200.00 }],
    total: 6200.00, payments: [{ amount: 6200.00, method: 'Cash', date: '27/12/2026', recordedBy: 'Seller' }],
    saleStatus: 'Completed', paymentStatus: 'Paid', createdBy: 'Seller',
  },
  {
    id: 's2', reference: 'SAL-00125', date: '27/12/2026', customerName: 'Tigist Mekonnen', customerType: 'Non-member',
    items: [
      { productId: 'p4', productName: 'Maize Seed 10kg', productCode: 'SED-MAZ-010', quantity: 3, unit: 'bag', unitPrice: 500.00, lineTotal: 1500.00 },
      { productId: 'p5', productName: 'Urea Fertilizer 50kg', productCode: 'FER-URE-050', quantity: 1, unit: 'bag', unitPrice: 2100.00, lineTotal: 2100.00 },
    ],
    total: 3600.00, payments: [{ amount: 2000.00, method: 'Mobile Money', date: '27/12/2026', recordedBy: 'Cashier' }],
    saleStatus: 'Completed', paymentStatus: 'Partially Paid', createdBy: 'Seller', dueDate: '10/01/2027',
  },
]
