import { apiClient } from '../api/client'
import { partyService, type CreatePartyInput } from './partyService'
import type { Customer, Party, PartyStatus } from '../../features/parties/types'

interface CustomerResponse {
  id: string
  partyId: string
  status: 'ACTIVE' | 'INACTIVE'
  classification: 'MEMBER' | 'NON_MEMBER'
  party: {
    id: string
    type: 'INDIVIDUAL' | 'ORGANIZATION'
    name: string
    phone: string
    email: string | null
    address: string
    contactPerson: string | null
    status: 'ACTIVE' | 'INACTIVE'
    member: object | null
  }
}

interface CustomerEnvelope {
  success: boolean
  data: { customer: CustomerResponse }
}

interface CustomerListEnvelope {
  success: boolean
  data: {
    customers: CustomerResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

export type CustomerClassification = 'member' | 'non-member'
export type CustomerRecord = Customer & {
  party: Party
  classification: CustomerClassification
}

export interface CustomerListParams {
  page: number
  limit: number
  search?: string
  status?: PartyStatus
  classification?: CustomerClassification
}

export interface CustomerListResult {
  customers: CustomerRecord[]
  pagination: CustomerListEnvelope['data']['pagination']
}

export type CreateCustomerInput =
  | { partyId: string; party?: never }
  | { party: CreatePartyInput; partyId?: never }

export interface UpdateCustomerInput {
  status?: PartyStatus
}

function mapParty(party: CustomerResponse['party']): Party {
  return {
    id: party.id,
    type: party.type === 'INDIVIDUAL' ? 'individual' : 'organization',
    name: party.name,
    phone: party.phone,
    email: party.email ?? undefined,
    address: party.address,
    contactPerson: party.contactPerson ?? undefined,
    status: party.status === 'ACTIVE' ? 'active' : 'inactive',
  }
}

function mapCustomer(customer: CustomerResponse): CustomerRecord {
  return {
    id: customer.id,
    partyId: customer.partyId,
    status: customer.status === 'ACTIVE' ? 'active' : 'inactive',
    classification:
      customer.classification === 'MEMBER' ? 'member' : 'non-member',
    party: mapParty(customer.party),
  }
}

function toStatus(status: PartyStatus): 'ACTIVE' | 'INACTIVE' {
  return status === 'active' ? 'ACTIVE' : 'INACTIVE'
}

function toClassification(
  classification: CustomerClassification,
): 'MEMBER' | 'NON_MEMBER' {
  return classification === 'member' ? 'MEMBER' : 'NON_MEMBER'
}

function queryString(params: CustomerListParams): string {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.search?.trim()) search.set('search', params.search.trim())
  if (params.status) search.set('status', toStatus(params.status))
  if (params.classification) {
    search.set('classification', toClassification(params.classification))
  }
  return search.toString()
}

export const customerService = {
  async list(params: CustomerListParams): Promise<CustomerListResult> {
    const { data } = await apiClient.get<CustomerListEnvelope>(
      `/customers?${queryString(params)}`,
    )
    return {
      customers: data.customers.map(mapCustomer),
      pagination: data.pagination,
    }
  },

  async getById(id: string): Promise<CustomerRecord> {
    const { data } = await apiClient.get<CustomerEnvelope>(
      `/customers/${encodeURIComponent(id)}`,
    )
    return mapCustomer(data.customer)
  },

  async create(input: CreateCustomerInput): Promise<CustomerRecord> {
    const body = 'partyId' in input
      ? { partyId: input.partyId }
      : {
          party: {
            type: input.party.type === 'individual' ? 'INDIVIDUAL' : 'ORGANIZATION',
            name: input.party.name,
            phone: input.party.phone,
            email: input.party.email?.trim() || undefined,
            address: input.party.address,
            ...(input.party.type === 'organization' && {
              contactPerson: input.party.contactPerson?.trim() || undefined,
            }),
          },
        }
    const { data } = await apiClient.post<CustomerEnvelope>('/customers', body)
    return mapCustomer(data.customer)
  },

  async update(id: string, input: UpdateCustomerInput): Promise<CustomerRecord> {
    const body = {
      ...(input.status !== undefined && { status: toStatus(input.status) }),
    }
    const { data } = await apiClient.patch<CustomerEnvelope>(
      `/customers/${encodeURIComponent(id)}`,
      body,
    )
    return mapCustomer(data.customer)
  },

  async updateStatus(id: string, status: PartyStatus): Promise<CustomerRecord> {
    const { data } = await apiClient.patch<CustomerEnvelope>(
      `/customers/${encodeURIComponent(id)}/status`,
      { status: toStatus(status) },
    )
    return mapCustomer(data.customer)
  },

  async listEligibleParties(): Promise<Party[]> {
    const parties: Party[] = []
    let partyPages = 1
    for (let page = 1; page <= partyPages; page += 1) {
      const result = await partyService.list({
        page,
        limit: 100,
        status: 'active',
      })
      partyPages = result.pagination.totalPages
      parties.push(...result.parties)
    }

    const registeredPartyIds = new Set<string>()
    const firstPage = await customerService.list({ page: 1, limit: 100 })
    firstPage.customers.forEach((customer) =>
      registeredPartyIds.add(customer.partyId),
    )
    for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
      const result = await customerService.list({ page, limit: 100 })
      result.customers.forEach((customer) =>
        registeredPartyIds.add(customer.partyId),
      )
    }

    return parties.filter((party) => !registeredPartyIds.has(party.id))
  },
}
