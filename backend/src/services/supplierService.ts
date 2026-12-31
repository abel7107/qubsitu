import { createError } from '../middleware/error'
import { supplierRepository } from '../repositories/supplierRepository'
import type { SupplierWithParty } from '../repositories/supplierRepository'
import type {
  CreateSupplierInput,
  ListSuppliersQuery,
  SupplierStatus,
  UpdateSupplierInput,
} from '../validators/supplier'

export interface SupplierListResult {
  suppliers: SupplierWithParty[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

function rethrowPrismaError(error: unknown): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code
    if (code === 'P2002') {
      throw createError('Party is already registered as a Supplier', 409)
    }
    if (code === 'P2025') {
      throw createError('Supplier not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Party not found', 404)
    }
  }
  throw error
}

export const supplierService = {
  async register(input: CreateSupplierInput): Promise<SupplierWithParty> {
    if (Boolean(input.partyId) === Boolean(input.party)) {
      throw createError('Provide either partyId or Party details, but not both', 400)
    }

    try {
      return await supplierRepository.transaction(async (tx) => {
        let partyId = input.partyId
        if (partyId) {
          const party = await supplierRepository.findPartyById(partyId, tx)
          if (!party) throw createError('Party not found', 404)
          if (party.status !== 'ACTIVE') {
            throw createError('Inactive Parties cannot be registered as Suppliers', 400)
          }
          if (await supplierRepository.findByPartyId(partyId, tx)) {
            throw createError('Party is already registered as a Supplier', 409)
          }
        } else {
          const partyInput = input.party
          if (!partyInput) throw createError('Party details are required', 400)
          const party = await supplierRepository.createParty(
            {
              type: partyInput.type,
              name: partyInput.name,
              phone: partyInput.phone,
              email: partyInput.email ?? null,
              address: partyInput.address,
              contactPerson:
                partyInput.type === 'ORGANIZATION'
                  ? partyInput.contactPerson ?? null
                  : null,
            },
            tx,
          )
          partyId = party.id
        }

        return supplierRepository.create(
          { party: { connect: { id: partyId } } },
          tx,
        )
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async list(query: ListSuppliersQuery): Promise<SupplierListResult> {
    const { items, total } = await supplierRepository.findMany({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
      type: query.type,
    })
    return {
      suppliers: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string): Promise<SupplierWithParty> {
    const supplier = await supplierRepository.findById(id)
    if (!supplier) throw createError('Supplier not found', 404)
    return supplier
  },

  async update(id: string, input: UpdateSupplierInput): Promise<SupplierWithParty> {
    try {
      return await supplierRepository.update(id, {
        ...(input.status !== undefined && { status: input.status }),
      })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async updateStatus(id: string, status: SupplierStatus): Promise<SupplierWithParty> {
    try {
      return await supplierRepository.update(id, { status })
    } catch (error) {
      rethrowPrismaError(error)
    }
  },
}
