import { apiClient } from '../api/client'
import { partyService, type CreatePartyInput } from './partyService'
import type { Party, PartyStatus, Supplier } from '../../features/parties/types'

interface SupplierResponse {
  id: string
  partyId: string
  status: 'ACTIVE' | 'INACTIVE'
  party: {
    id: string
    type: 'INDIVIDUAL' | 'ORGANIZATION'
    name: string
    phone: string
    email: string | null
    address: string
    contactPerson: string | null
    status: 'ACTIVE' | 'INACTIVE'
  }
}

interface SupplierEnvelope {
  success: boolean
  data: { supplier: SupplierResponse }
}

interface SupplierListEnvelope {
  success: boolean
  data: {
    suppliers: SupplierResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

export type SupplierRecord = Supplier & { party: Party }

export interface SupplierListParams {
  page: number
  limit: number
  search?: string
  status?: PartyStatus
  type?: Party['type']
}

export interface SupplierListResult {
  suppliers: SupplierRecord[]
  pagination: SupplierListEnvelope['data']['pagination']
}

export type CreateSupplierInput =
  | { partyId: string; party?: never }
  | { party: CreatePartyInput; partyId?: never }

export interface UpdateSupplierInput {
  status?: PartyStatus
}

function mapParty(party: SupplierResponse['party']): Party {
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

function mapSupplier(supplier: SupplierResponse): SupplierRecord {
  return {
    id: supplier.id,
    partyId: supplier.partyId,
    status: supplier.status === 'ACTIVE' ? 'active' : 'inactive',
    party: mapParty(supplier.party),
  }
}

function toStatus(status: PartyStatus): 'ACTIVE' | 'INACTIVE' {
  return status === 'active' ? 'ACTIVE' : 'INACTIVE'
}

function toType(type: Party['type']): 'INDIVIDUAL' | 'ORGANIZATION' {
  return type === 'individual' ? 'INDIVIDUAL' : 'ORGANIZATION'
}

function queryString(params: SupplierListParams): string {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.search?.trim()) search.set('search', params.search.trim())
  if (params.status) search.set('status', toStatus(params.status))
  if (params.type) search.set('type', toType(params.type))
  return search.toString()
}

export const supplierService = {
  async list(params: SupplierListParams): Promise<SupplierListResult> {
    const { data } = await apiClient.get<SupplierListEnvelope>(
      `/suppliers?${queryString(params)}`,
    )
    return {
      suppliers: data.suppliers.map(mapSupplier),
      pagination: data.pagination,
    }
  },

  async getById(id: string): Promise<SupplierRecord> {
    const { data } = await apiClient.get<SupplierEnvelope>(
      `/suppliers/${encodeURIComponent(id)}`,
    )
    return mapSupplier(data.supplier)
  },

  async create(input: CreateSupplierInput): Promise<SupplierRecord> {
    const body = 'partyId' in input
      ? { partyId: input.partyId }
      : {
          party: {
            type: toType(input.party.type),
            name: input.party.name,
            phone: input.party.phone,
            email: input.party.email?.trim() || undefined,
            address: input.party.address,
            ...(input.party.type === 'organization' && {
              contactPerson: input.party.contactPerson?.trim() || undefined,
            }),
          },
        }
    const { data } = await apiClient.post<SupplierEnvelope>('/suppliers', body)
    return mapSupplier(data.supplier)
  },

  async update(id: string, input: UpdateSupplierInput): Promise<SupplierRecord> {
    const body = {
      ...(input.status !== undefined && { status: toStatus(input.status) }),
    }
    const { data } = await apiClient.patch<SupplierEnvelope>(
      `/suppliers/${encodeURIComponent(id)}`,
      body,
    )
    return mapSupplier(data.supplier)
  },

  async updateStatus(id: string, status: PartyStatus): Promise<SupplierRecord> {
    const { data } = await apiClient.patch<SupplierEnvelope>(
      `/suppliers/${encodeURIComponent(id)}/status`,
      { status: toStatus(status) },
    )
    return mapSupplier(data.supplier)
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
    const firstPage = await supplierService.list({ page: 1, limit: 100 })
    firstPage.suppliers.forEach((supplier) =>
      registeredPartyIds.add(supplier.partyId),
    )
    for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
      const result = await supplierService.list({ page, limit: 100 })
      result.suppliers.forEach((supplier) =>
        registeredPartyIds.add(supplier.partyId),
      )
    }

    return parties.filter((party) => !registeredPartyIds.has(party.id))
  },
}
