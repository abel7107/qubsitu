import { apiClient } from '../api/client'
import type { Party } from '../../features/parties/types'

interface PartyResponse {
  id: string
  type: 'INDIVIDUAL' | 'ORGANIZATION'
  name: string
  phone: string
  email: string | null
  address: string
  contactPerson: string | null
  status: 'ACTIVE' | 'INACTIVE'
}

interface PartyListEnvelope {
  success: boolean
  data: {
    parties: PartyResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

export interface PartyListParams {
  page: number
  limit: number
  search?: string
  type?: Party['type']
  status?: Party['status']
}

export interface PartyListResult {
  parties: Party[]
  pagination: PartyListEnvelope['data']['pagination']
}

export interface CreatePartyInput {
  type: Party['type']
  name: string
  phone: string
  email?: string
  address: string
  contactPerson?: string
}

export interface UpdatePartyInput {
  type?: Party['type']
  name?: string
  phone?: string
  email?: string | null
  address?: string
  contactPerson?: string | null
}

interface PartyEnvelope {
  success: boolean
  data: { party: PartyResponse }
}

function mapParty(party: PartyResponse): Party {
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

function toPartyType(type: Party['type']): PartyResponse['type'] {
  return type === 'individual' ? 'INDIVIDUAL' : 'ORGANIZATION'
}

function toPartyStatus(status: Party['status']): PartyResponse['status'] {
  return status === 'active' ? 'ACTIVE' : 'INACTIVE'
}

function queryString(params: PartyListParams): string {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.search?.trim()) search.set('search', params.search.trim())
  if (params.type) search.set('type', toPartyType(params.type))
  if (params.status) search.set('status', toPartyStatus(params.status))
  return search.toString()
}

export const partyService = {
  async list(params: PartyListParams): Promise<PartyListResult> {
    const { data } = await apiClient.get<PartyListEnvelope>(
      `/parties?${queryString(params)}`,
    )
    return {
      parties: data.parties.map(mapParty),
      pagination: data.pagination,
    }
  },

  async listActiveIndividuals(): Promise<Party[]> {
    const limit = 100
    const parties: Party[] = []
    let totalPages = 1

    for (let page = 1; page <= totalPages; page += 1) {
      const { data } = await apiClient.get<PartyListEnvelope>(`/parties?${queryString({
        page,
        limit,
        type: 'individual',
        status: 'active',
      })}`)
      totalPages = data.pagination.totalPages
      parties.push(...data.parties.map(mapParty))
    }

    return parties
  },

  async getById(id: string): Promise<Party> {
    const { data } = await apiClient.get<PartyEnvelope>(
      `/parties/${encodeURIComponent(id)}`,
    )
    return mapParty(data.party)
  },

  async create(input: CreatePartyInput): Promise<Party> {
    const { data } = await apiClient.post<PartyEnvelope>('/parties', {
      type: toPartyType(input.type),
      name: input.name,
      phone: input.phone,
      email: input.email?.trim() || undefined,
      address: input.address,
      ...(input.type === 'organization' && {
        contactPerson: input.contactPerson?.trim() || undefined,
      }),
    })
    return mapParty(data.party)
  },

  async update(id: string, input: UpdatePartyInput): Promise<Party> {
    const body = {
      ...(input.type !== undefined && { type: toPartyType(input.type) }),
      ...(input.name !== undefined && { name: input.name }),
      ...(input.phone !== undefined && { phone: input.phone }),
      ...(input.email !== undefined && {
        email: input.email?.trim() || null,
      }),
      ...(input.address !== undefined && { address: input.address }),
      ...(input.contactPerson !== undefined && {
        contactPerson: input.contactPerson?.trim() || null,
      }),
    }
    const { data } = await apiClient.patch<PartyEnvelope>(
      `/parties/${encodeURIComponent(id)}`,
      body,
    )
    return mapParty(data.party)
  },

  async updateStatus(id: string, status: Party['status']): Promise<Party> {
    const { data } = await apiClient.patch<PartyEnvelope>(
      `/parties/${encodeURIComponent(id)}/status`,
      { status: toPartyStatus(status) },
    )
    return mapParty(data.party)
  },
}
