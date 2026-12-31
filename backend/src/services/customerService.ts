import { createError } from '../middleware/error'
import { customerRepository } from '../repositories/customerRepository'
import type { CustomerWithParty } from '../repositories/customerRepository'
import type {
  CreateCustomerInput,
  CustomerClassification,
  CustomerStatus,
  ListCustomersQuery,
  UpdateCustomerInput,
} from '../validators/customer'

export type CustomerRecord = CustomerWithParty & {
  classification: CustomerClassification
}

export interface CustomerListResult {
  customers: CustomerRecord[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

function withClassification(customer: CustomerWithParty): CustomerRecord {
  return {
    ...customer,
    classification: customer.party.member ? 'MEMBER' : 'NON_MEMBER',
  }
}

function rethrowPrismaError(error: unknown): never {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: string }).code
    if (code === 'P2002') {
      throw createError('Party already has a Customer relationship', 409)
    }
    if (code === 'P2025') {
      throw createError('Customer not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Party not found', 404)
    }
  }
  throw error
}

export const customerService = {
  async register(input: CreateCustomerInput): Promise<CustomerRecord> {
    if (Boolean(input.partyId) === Boolean(input.party)) {
      throw createError('Provide either partyId or Party details, but not both', 400)
    }

    try {
      const customer = await customerRepository.transaction(async (tx) => {
        let partyId = input.partyId
        if (partyId) {
          const party = await customerRepository.findPartyById(partyId, tx)
          if (!party) throw createError('Party not found', 404)
          if (party.status !== 'ACTIVE') {
            throw createError('Inactive Parties cannot be registered as Customers', 400)
          }
          if (await customerRepository.findByPartyId(partyId, tx)) {
            throw createError('Party is already registered as a Customer', 409)
          }
        } else {
          const partyInput = input.party
          if (!partyInput) throw createError('Party details are required', 400)
          const party = await customerRepository.createParty(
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

        return customerRepository.create(
          { party: { connect: { id: partyId } } },
          tx,
        )
      })
      return withClassification(customer)
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async list(query: ListCustomersQuery): Promise<CustomerListResult> {
    const { items, total } = await customerRepository.findMany({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
      classification: query.classification,
    })
    return {
      customers: items.map(withClassification),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string): Promise<CustomerRecord> {
    const customer = await customerRepository.findById(id)
    if (!customer) throw createError('Customer not found', 404)
    return withClassification(customer)
  },

  async update(id: string, input: UpdateCustomerInput): Promise<CustomerRecord> {
    try {
      const customer = await customerRepository.update(id, {
        ...(input.status !== undefined && { status: input.status }),
      })
      return withClassification(customer)
    } catch (error) {
      rethrowPrismaError(error)
    }
  },

  async updateStatus(id: string, status: CustomerStatus): Promise<CustomerRecord> {
    try {
      const customer = await customerRepository.update(id, { status })
      return withClassification(customer)
    } catch (error) {
      rethrowPrismaError(error)
    }
  },
}
