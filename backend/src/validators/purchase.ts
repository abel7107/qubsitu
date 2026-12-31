import { z } from 'zod'

export const purchaseSellerSourceSchema = z.enum(['REGISTERED_PARTY', 'UNREGISTERED_SELLER'])
export const purchasePaymentStatusSchema = z.enum(['UNPAID', 'PARTIALLY_PAID', 'PAID'])
export const purchaseReceivingStatusSchema = z.enum(['NOT_RECEIVED', 'PARTIALLY_RECEIVED', 'RECEIVED'])
export const purchasePaymentMethodSchema = z.enum(['CASH', 'BANK_TRANSFER', 'MOBILE_MONEY'])

const decimalQuantity = z.coerce.number().finite().positive()
const decimalCost = z.coerce.number().finite().min(0)
const optionalText = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().max(1000).optional(),
)

export const createPurchaseSchema = z.object({
  sellerSource: purchaseSellerSourceSchema,
  partyId: z.string().trim().min(1).optional(),
  sellerName: z.string().trim().min(1).max(300).optional(),
  sellerPhone: z.string().trim().max(100).optional(),
  sellerAddress: z.string().trim().max(500).optional(),
  purchaseDate: z.coerce.date(),
  expectedDeliveryDate: z.coerce.date().optional(),
  notes: optionalText,
  items: z.array(z.object({
    productId: z.string().trim().min(1),
    quantityOrdered: decimalQuantity,
    purchaseUnit: z.enum(['KG', 'QT', 'BAG']),
    unitCost: decimalCost,
  }).strict()).min(1).max(200),
}).strict().superRefine((input, ctx) => {
  if (input.sellerSource === 'REGISTERED_PARTY' && !input.partyId) {
    ctx.addIssue({ code: 'custom', path: ['partyId'], message: 'partyId is required for a registered seller' })
  }
  if (input.sellerSource === 'UNREGISTERED_SELLER' && !input.sellerName) {
    ctx.addIssue({ code: 'custom', path: ['sellerName'], message: 'sellerName is required for an unregistered seller' })
  }
  const ids = input.items.map((item) => item.productId)
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: 'custom', path: ['items'], message: 'Duplicate product lines are not allowed' })
  }
})

export const purchaseIdParamSchema = z.object({ id: z.string().trim().min(1) })

export const receivePurchaseSchema = z.object({
  receiptDate: z.coerce.date().optional(),
  notes: optionalText,
  idempotencyKey: z.string().trim().min(8).max(200),
  items: z.array(z.object({
    purchaseItemId: z.string().trim().min(1),
    quantityReceived: decimalQuantity,
  }).strict()).min(1).max(200),
}).strict()

export const createPurchasePaymentSchema = z.object({
  amount: decimalCost.refine((value) => value > 0, 'amount must be greater than zero'),
  paymentMethod: purchasePaymentMethodSchema,
  paymentDate: z.coerce.date(),
  reference: z.string().trim().max(200).optional(),
  notes: optionalText,
}).strict()

export const createPurchaseReturnSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
  notes: optionalText,
  returnDate: z.coerce.date().optional(),
  idempotencyKey: z.string().trim().min(8).max(200),
  items: z.array(z.object({
    purchaseItemId: z.string().trim().min(1),
    quantity: decimalQuantity,
  }).strict()).min(1).max(200),
}).strict()

export const listPurchasesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().min(1).max(200).optional(),
  ),
  sellerSource: purchaseSellerSourceSchema.optional(),
  paymentStatus: purchasePaymentStatusSchema.optional(),
  receivingStatus: purchaseReceivingStatusSchema.optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
}).superRefine((query, ctx) => {
  if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
    ctx.addIssue({ code: 'custom', path: ['toDate'], message: 'toDate must be on or after fromDate' })
  }
})

export type CreatePurchaseInput = z.infer<typeof createPurchaseSchema>
export type ReceivePurchaseInput = z.infer<typeof receivePurchaseSchema>
export type CreatePurchasePaymentInput = z.infer<typeof createPurchasePaymentSchema>
export type CreatePurchaseReturnInput = z.infer<typeof createPurchaseReturnSchema>
export type ListPurchasesQuery = z.infer<typeof listPurchasesQuerySchema>
