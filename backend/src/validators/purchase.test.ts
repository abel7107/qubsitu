import { describe, expect, it } from 'vitest'
import {
  createPurchasePaymentSchema,
  createPurchaseSchema,
  receivePurchaseSchema,
  createPurchaseReturnSchema,
} from './purchase'

describe('purchase validators', () => {
  it('accepts a registered purchase with multiple distinct items', () => {
    const result = createPurchaseSchema.safeParse({
      sellerSource: 'REGISTERED_PARTY',
      partyId: 'party-1',
      purchaseDate: '2026-12-31',
      items: [
        { productId: 'product-1', quantityOrdered: 10, purchaseUnit: 'KG', unitCost: 25 },
        { productId: 'product-2', quantityOrdered: 2, purchaseUnit: 'QT', unitCost: 1000 },
      ],
    })
    expect(result.success).toBe(true)
  })

  it('rejects an unregistered purchase without a seller name', () => {
    const result = createPurchaseSchema.safeParse({
      sellerSource: 'UNREGISTERED_SELLER',
      purchaseDate: '2026-12-31',
      items: [{ productId: 'product-1', quantityOrdered: 1, purchaseUnit: 'BAG', unitCost: 10 }],
    })
    expect(result.success).toBe(false)
  })

  it('rejects duplicate purchase item lines', () => {
    const result = createPurchaseSchema.safeParse({
      sellerSource: 'UNREGISTERED_SELLER',
      sellerName: 'Local seller',
      purchaseDate: '2026-12-31',
      items: [
        { productId: 'product-1', quantityOrdered: 1, purchaseUnit: 'BAG', unitCost: 10 },
        { productId: 'product-1', quantityOrdered: 2, purchaseUnit: 'BAG', unitCost: 10 },
      ],
    })
    expect(result.success).toBe(false)
  })

  it('validates receiving and return quantities are positive', () => {
    expect(receivePurchaseSchema.safeParse({
      idempotencyKey: 'receive-key-123',
      items: [{ purchaseItemId: 'item-1', quantityReceived: 0 }],
    }).success).toBe(false)
    expect(createPurchaseReturnSchema.safeParse({
      reason: 'Damaged',
      idempotencyKey: 'return-key-123',
      items: [{ purchaseItemId: 'item-1', quantity: -1 }],
    }).success).toBe(false)
  })

  it('rejects zero and credit payments', () => {
    expect(createPurchasePaymentSchema.safeParse({
      amount: 0,
      paymentMethod: 'CASH',
      paymentDate: '2026-12-31',
    }).success).toBe(false)
    expect(createPurchasePaymentSchema.safeParse({
      amount: 10,
      paymentMethod: 'CREDIT',
      paymentDate: '2026-12-31',
    }).success).toBe(false)
  })
})
