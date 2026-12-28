import type { Purchase } from '../types'

export const purchases: Purchase[] = [
  {
    id: 'pf1', reference: 'FP-0001', date: '27/12/2026', type: 'Farmer', partyName: 'Abebe Kebede',
    items: [{ productId: 'p1', name: 'Wheat', code: 'GRN-WHT-001', quantity: 50, unit: 'qt', unitPrice: 2800, lineTotal: 140000 }],
    total: 140000, payments: [{ amount: 140000, method: 'Cash', date: '27/12/2026', recordedBy: 'Buyer' }],
    paymentStatus: 'Paid', receivingStatus: 'Received', receivedQuantity: 50, expectedQuantity: 50, buyer: 'Buyer',
  },
  {
    id: 'ps1', reference: 'SP-0001', date: '27/12/2026', type: 'Supplier', partyName: 'Green Supply Co.',
    items: [
      { productId: 'p4', name: 'Maize Seed 10kg', code: 'SED-MAZ-010', quantity: 100, unit: 'bag', unitPrice: 420, lineTotal: 42000 },
      { productId: 'p5', name: 'Urea Fertilizer 50kg', code: 'FER-URE-050', quantity: 50, unit: 'bag', unitPrice: 1850, lineTotal: 92500 },
    ],
    total: 134500, payments: [{ amount: 50000, method: 'Mobile Money', date: '27/12/2026', reference: 'MT123', recordedBy: 'Cashier' }],
    paymentStatus: 'Partially Paid', receivingStatus: 'Partially Received', receivedQuantity: 95, expectedQuantity: 100, dueDate: '10/01/2027', buyer: 'Buyer',
  },
]
