import { randomUUID } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { createError } from '../middleware/error'
import { purchaseRepository } from '../repositories/purchaseRepository'
import { stockService } from './stockService'
import type {
  CreatePurchaseInput,
  CreatePurchasePaymentInput,
  CreatePurchaseReturnInput,
  ListPurchasesQuery,
  ReceivePurchaseInput,
} from '../validators/purchase'

const decimal = (value: number | string | Prisma.Decimal) =>
  value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value.toString())

function reference(prefix: string): string {
  return `${prefix}-${randomUUID().toUpperCase()}`
}

async function employeeId(userId: string, tx: Prisma.TransactionClient): Promise<string> {
  const user = await purchaseRepository.findEmployeeIdByUserId(userId, tx)
  if (!user) throw createError('Employee account not found', 403)
  return user.employeeId
}

function paymentStatus(total: Prisma.Decimal, paid: Prisma.Decimal): 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' {
  if (paid.isZero()) return 'UNPAID'
  if (paid.lessThan(total)) return 'PARTIALLY_PAID'
  return 'PAID'
}

export const purchaseService = {
  async create(input: CreatePurchaseInput, userId: string) {
    return purchaseRepository.transaction(async (tx) => {
      const recordedBy = await employeeId(userId, tx)
      let partyId: string | null = null
      let sellerName = input.sellerName?.trim()
      let sellerPhone = input.sellerPhone?.trim() || null
      let sellerAddress = input.sellerAddress?.trim() || null

      if (input.sellerSource === 'REGISTERED_PARTY') {
        if (!input.partyId) throw createError('Registered seller Party reference is required', 400)
        const party = await purchaseRepository.findParty(input.partyId, tx)
        if (!party) throw createError('Registered seller Party not found', 404)
        if (party.status !== 'ACTIVE') throw createError('Inactive registered sellers cannot be used', 400)
        partyId = party.id
        sellerName = party.name
        sellerPhone = party.phone
        sellerAddress = party.address
      }
      if (!sellerName) throw createError('Seller name is required', 400)

      const itemData: Prisma.PurchaseItemUncheckedCreateInput[] = []
      let subtotal = new Prisma.Decimal(0)
      for (const item of input.items) {
        const product = await purchaseRepository.findProduct(item.productId, tx)
        if (!product) throw createError(`Product not found: ${item.productId}`, 404)
        if (product.status !== 'ACTIVE') throw createError(`Product is inactive: ${product.name}`, 400)
        if (product.unit !== item.purchaseUnit) {
          throw createError(`Purchase unit must match the product unit (${product.unit})`, 400)
        }
        const quantity = decimal(item.quantityOrdered)
        const unitCost = decimal(item.unitCost).toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP)
        const lineTotal = quantity.mul(unitCost).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
        subtotal = subtotal.plus(lineTotal)
        itemData.push({
          purchaseId: '',
          productId: product.id,
          productNameSnapshot: product.name,
          productCodeSnapshot: product.code,
          quantityOrdered: quantity,
          quantityReceived: new Prisma.Decimal(0),
          purchaseUnit: item.purchaseUnit,
          unitCost,
          lineTotal,
          quantityReturned: new Prisma.Decimal(0),
        })
      }
      const total = subtotal.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
      const purchase = await purchaseRepository.create({
        reference: reference('PUR'),
        partyId,
        sellerNameSnapshot: sellerName,
        sellerSource: input.sellerSource,
        sellerPhoneSnapshot: sellerPhone,
        sellerAddressSnapshot: sellerAddress,
        purchaseDate: input.purchaseDate,
        expectedDeliveryDate: input.expectedDeliveryDate ?? null,
        notes: input.notes ?? null,
        subtotal: total,
        total,
        paymentStatus: 'UNPAID',
        receivingStatus: 'NOT_RECEIVED',
        createdByEmployeeId: recordedBy,
      }, tx)
      await purchaseRepository.createItems(itemData.map((item) => ({ ...item, purchaseId: purchase.id })), tx)
      return purchaseRepository.findById(purchase.id, tx)
    })
  },

  async list(query: ListPurchasesQuery) {
    const { items, total } = await purchaseRepository.list(query)
    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string) {
    const purchase = await purchaseRepository.findById(id)
    if (!purchase) throw createError('Purchase not found', 404)
    return purchase
  },

  async receive(id: string, input: ReceivePurchaseInput, userId: string) {
    return purchaseRepository.transaction(async (tx) => {
      const existing = await purchaseRepository.findReceiptByKey(input.idempotencyKey, tx)
      if (existing) return purchaseRepository.findById(id, tx)

      const purchase = await purchaseRepository.findPurchaseForUpdate(id, tx)
      if (!purchase) throw createError('Purchase not found', 404)
      const recordedBy = await employeeId(userId, tx)
      const receipt = await purchaseRepository.createReceipt({
        receiptReference: reference('REC'),
        purchaseId: purchase.id,
        receiptDate: input.receiptDate ?? new Date(),
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey,
        createdByEmployeeId: recordedBy,
      }, tx)

      const ids = input.items.map((item) => item.purchaseItemId)
      if (new Set(ids).size !== ids.length) throw createError('Duplicate purchase items in receiving request', 400)

      const movements: Prisma.PurchaseReceiptItemUncheckedCreateInput[] = []
      for (const received of input.items) {
        const item = purchase.items.find((candidate) => candidate.id === received.purchaseItemId)
        if (!item) throw createError('Receiving item does not belong to this purchase', 400)
        const quantity = decimal(received.quantityReceived)
        const receivedBefore = decimal(item.quantityReceived)
        const remaining = decimal(item.quantityOrdered).minus(receivedBefore)
        if (remaining.lessThan(quantity)) throw createError(`Receiving quantity exceeds remaining quantity for ${item.productNameSnapshot}`, 409)

        const stockResult = await stockService.stockInInTransaction(tx, {
          productId: item.productId,
          quantity: Number(quantity.toString()),
          unitCost: Number(decimal(item.unitCost).toString()),
          source: 'PURCHASE_RECEIVING',
          sourceReference: purchase.reference,
          idempotencyKey: `${input.idempotencyKey}:${item.id}`,
        }, userId)
        await purchaseRepository.updatePurchaseItem(item.id, {
          quantityReceived: receivedBefore.plus(quantity),
        }, tx)
        movements.push({
          purchaseReceiptId: receipt.id,
          purchaseItemId: item.id,
          quantityReceived: quantity,
          stockMovementId: stockResult.movement.id,
        })
      }
      await purchaseRepository.createReceiptItems(movements, tx)

      const updated = await purchaseRepository.findPurchaseForUpdate(id, tx)
      if (!updated) throw createError('Purchase not found', 404)
      const allReceived = updated.items.every((item) => decimal(item.quantityReceived).greaterThanOrEqualTo(decimal(item.quantityOrdered)))
      const anyReceived = updated.items.some((item) => decimal(item.quantityReceived).greaterThan(0))
      await purchaseRepository.updatePurchase(id, {
        receivingStatus: allReceived ? 'RECEIVED' : anyReceived ? 'PARTIALLY_RECEIVED' : 'NOT_RECEIVED',
      }, tx)
      return purchaseRepository.findById(id, tx)
    })
  },

  async addPayment(id: string, input: CreatePurchasePaymentInput, userId: string) {
    return purchaseRepository.transaction(async (tx) => {
      const purchase = await purchaseRepository.findPurchaseForUpdate(id, tx)
      if (!purchase) throw createError('Purchase not found', 404)
      const recordedBy = await employeeId(userId, tx)
      const paid = purchase.payments.reduce(
        (sum, payment) => sum.plus(decimal(payment.amount)),
        new Prisma.Decimal(0),
      )
      const amount = decimal(input.amount).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
      const total = decimal(purchase.total)
      if (paid.plus(amount).greaterThan(total)) throw createError('Payment would exceed the purchase total', 409)
      await purchaseRepository.createPayment({
        purchaseId: purchase.id,
        amount,
        paymentMethod: input.paymentMethod,
        paymentDate: input.paymentDate,
        reference: input.reference ?? null,
        notes: input.notes ?? null,
        recordedByEmployeeId: recordedBy,
      }, tx)
      const newPaid = paid.plus(amount)
      await purchaseRepository.updatePurchase(id, { paymentStatus: paymentStatus(total, newPaid) }, tx)
      return purchaseRepository.findById(id, tx)
    })
  },

  async createReturn(id: string, input: CreatePurchaseReturnInput, userId: string) {
    return purchaseRepository.transaction(async (tx) => {
      const existing = await purchaseRepository.findReturnByKey(input.idempotencyKey, tx)
      if (existing) return purchaseRepository.findById(id, tx)
      const purchase = await purchaseRepository.findPurchaseForUpdate(id, tx)
      if (!purchase) throw createError('Purchase not found', 404)
      const recordedBy = await employeeId(userId, tx)
      const ids = input.items.map((item) => item.purchaseItemId)
      if (new Set(ids).size !== ids.length) throw createError('Duplicate purchase items in return request', 400)

      const returnItems: Prisma.PurchaseReturnItemUncheckedCreateInput[] = []
      let totalReturnValue = new Prisma.Decimal(0)
      for (const returned of input.items) {
        const item = purchase.items.find((candidate) => candidate.id === returned.purchaseItemId)
        if (!item) throw createError('Return item does not belong to this purchase', 400)
        const quantity = decimal(returned.quantity)
        const eligible = decimal(item.quantityReceived).minus(decimal(item.quantityReturned))
        if (eligible.lessThan(quantity)) throw createError(`Return quantity exceeds eligible quantity for ${item.productNameSnapshot}`, 409)
        const lineTotal = quantity.mul(decimal(item.unitCost)).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP)
        totalReturnValue = totalReturnValue.plus(lineTotal)
        const stockResult = await stockService.stockOutInTransaction(tx, {
          productId: item.productId,
          quantity: Number(quantity.toString()),
          source: 'PURCHASE_RETURN',
          sourceReference: purchase.reference,
          idempotencyKey: `${input.idempotencyKey}:${item.id}`,
        }, userId)
        await purchaseRepository.updatePurchaseItem(item.id, {
          quantityReturned: decimal(item.quantityReturned).plus(quantity),
        }, tx)
        returnItems.push({
          purchaseReturnId: '',
          purchaseItemId: item.id,
          quantity,
          unitCostSnapshot: decimal(item.unitCost),
          lineTotal,
          stockMovementId: stockResult.movement.id,
        })
      }
      const purchaseReturn = await purchaseRepository.createReturn({
        reference: reference('RET'),
        purchaseId: purchase.id,
        reason: input.reason,
        notes: input.notes ?? null,
        returnDate: input.returnDate ?? new Date(),
        totalReturnValue: totalReturnValue.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
        idempotencyKey: input.idempotencyKey,
        createdByEmployeeId: recordedBy,
      }, tx)
      await purchaseRepository.createReturnItems(returnItems.map((item) => ({
        ...item,
        purchaseReturnId: purchaseReturn.id,
      })), tx)
      return purchaseRepository.findById(id, tx)
    })
  },
}
