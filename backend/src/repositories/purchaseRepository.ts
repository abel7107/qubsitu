import { prisma } from '../config/db'
import { Prisma } from '@prisma/client'

const detailInclude = {
  party: { select: { id: true, type: true, name: true, phone: true, address: true, status: true } },
  createdBy: { select: { id: true, employeeNumber: true, fullName: true } },
  items: {
    include: {
      product: { select: { id: true, code: true, name: true, unit: true, status: true } },
      receiptItems: { include: { stockMovement: { select: { id: true, reference: true, movementDate: true } } } },
      returnItems: { include: { stockMovement: { select: { id: true, reference: true, movementDate: true } } } },
    },
  },
  payments: { include: { recordedBy: { select: { id: true, employeeNumber: true, fullName: true } } }, orderBy: [{ paymentDate: 'desc' }, { createdAt: 'desc' }] },
  receipts: { include: { items: true }, orderBy: [{ receiptDate: 'desc' }, { createdAt: 'desc' }] },
  returns: { include: { items: true, createdBy: { select: { id: true, employeeNumber: true, fullName: true } } }, orderBy: [{ returnDate: 'desc' }, { createdAt: 'desc' }] },
} satisfies Prisma.PurchaseInclude

export type PurchaseDetail = Prisma.PurchaseGetPayload<{ include: typeof detailInclude }>

export const purchaseRepository = {
  transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  },
  async findParty(id: string, tx: Prisma.TransactionClient) {
    return tx.party.findUnique({ where: { id } })
  },
  async findProduct(id: string, tx: Prisma.TransactionClient) {
    return tx.product.findUnique({ where: { id } })
  },
  async findEmployeeIdByUserId(userId: string, tx: Prisma.TransactionClient) {
    return tx.user.findUnique({ where: { id: userId }, select: { employeeId: true } })
  },
  async create(data: Prisma.PurchaseUncheckedCreateInput, tx: Prisma.TransactionClient) {
    return tx.purchase.create({ data })
  },
  async createItems(items: Prisma.PurchaseItemUncheckedCreateInput[], tx: Prisma.TransactionClient) {
    await tx.purchaseItem.createMany({ data: items })
  },
  async findById(id: string, tx?: Prisma.TransactionClient): Promise<PurchaseDetail | null> {
    const client = tx ?? prisma
    return client.purchase.findUnique({ where: { id }, include: detailInclude })
  },
  async findPurchaseForUpdate(id: string, tx: Prisma.TransactionClient) {
    return tx.purchase.findUnique({
      where: { id },
      include: { items: true, payments: true, returns: { include: { items: true } } },
    })
  },
  async findReceiptByKey(idempotencyKey: string, tx: Prisma.TransactionClient) {
    return tx.purchaseReceipt.findUnique({ where: { idempotencyKey }, include: { items: true } })
  },
  async findReturnByKey(idempotencyKey: string, tx: Prisma.TransactionClient) {
    return tx.purchaseReturn.findUnique({ where: { idempotencyKey }, include: { items: true } })
  },
  async createReceipt(data: Prisma.PurchaseReceiptUncheckedCreateInput, tx: Prisma.TransactionClient) {
    return tx.purchaseReceipt.create({ data })
  },
  async createReceiptItems(items: Prisma.PurchaseReceiptItemUncheckedCreateInput[], tx: Prisma.TransactionClient) {
    await tx.purchaseReceiptItem.createMany({ data: items })
  },
  async updatePurchaseItem(id: string, data: Prisma.PurchaseItemUncheckedUpdateInput, tx: Prisma.TransactionClient) {
    return tx.purchaseItem.update({ where: { id }, data })
  },
  async updatePurchase(id: string, data: Prisma.PurchaseUncheckedUpdateInput, tx: Prisma.TransactionClient) {
    return tx.purchase.update({ where: { id }, data })
  },
  async createPayment(data: Prisma.PurchasePaymentUncheckedCreateInput, tx: Prisma.TransactionClient) {
    return tx.purchasePayment.create({ data })
  },
  async createReturn(data: Prisma.PurchaseReturnUncheckedCreateInput, tx: Prisma.TransactionClient) {
    return tx.purchaseReturn.create({ data })
  },
  async createReturnItems(items: Prisma.PurchaseReturnItemUncheckedCreateInput[], tx: Prisma.TransactionClient) {
    await tx.purchaseReturnItem.createMany({ data: items })
  },
  async list(query: {
    page: number
    limit: number
    search?: string
    sellerSource?: Prisma.PurchaseWhereInput['sellerSource']
    paymentStatus?: Prisma.PurchaseWhereInput['paymentStatus']
    receivingStatus?: Prisma.PurchaseWhereInput['receivingStatus']
    fromDate?: Date
    toDate?: Date
  }) {
    const where: Prisma.PurchaseWhereInput = {}
    if (query.search) {
      where.OR = [
        { reference: { contains: query.search, mode: 'insensitive' } },
        { sellerNameSnapshot: { contains: query.search, mode: 'insensitive' } },
      ]
    }
    if (query.sellerSource) where.sellerSource = query.sellerSource
    if (query.paymentStatus) where.paymentStatus = query.paymentStatus
    if (query.receivingStatus) where.receivingStatus = query.receivingStatus
    if (query.fromDate || query.toDate) {
      where.purchaseDate = {}
      if (query.fromDate) where.purchaseDate.gte = query.fromDate
      if (query.toDate) where.purchaseDate.lte = query.toDate
    }
    const [items, total] = await Promise.all([
      prisma.purchase.findMany({
        where,
        include: detailInclude,
        orderBy: [{ purchaseDate: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.purchase.count({ where }),
    ])
    return { items, total }
  },
}
