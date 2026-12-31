import { apiClient } from '../api/client'
import { partyService } from './partyService'
import type { Gender, Member, Party, PartyStatus } from '../../features/parties/types'

interface MemberResponse {
  id: string
  partyId: string
  membershipNumber: string
  gender: 'MALE' | 'FEMALE' | 'OTHER'
  registrationDate: string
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

export type MemberRecord = Member & { party: Party }

interface MemberEnvelope {
  success: boolean
  data: { member: MemberResponse }
}

interface MemberListEnvelope {
  success: boolean
  data: {
    members: MemberResponse[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}

export interface MemberListResult {
  members: MemberRecord[]
  pagination: MemberListEnvelope['data']['pagination']
}

export interface MemberListParams {
  page: number
  limit: number
  search?: string
  status?: PartyStatus
}

export interface RegisterMemberInput {
  partyId?: string
  party?: Pick<Party, 'name' | 'phone' | 'email' | 'address'>
  membershipNumber: string
  gender: Gender
  registrationDate: string
}

export type UpdateMemberInput = Pick<
  Member,
  'membershipNumber' | 'gender' | 'registrationDate'
>

function mapParty(party: MemberResponse['party']): Party {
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

function mapMember(member: MemberResponse): MemberRecord {
  return {
    id: member.id,
    partyId: member.partyId,
    membershipNumber: member.membershipNumber,
    gender: member.gender.toLowerCase() as Gender,
    registrationDate: member.registrationDate.slice(0, 10),
    status: member.status === 'ACTIVE' ? 'active' : 'inactive',
    party: mapParty(member.party),
  }
}

function toGender(gender: Gender): MemberResponse['gender'] {
  return gender.toUpperCase() as MemberResponse['gender']
}

function toStatus(status: PartyStatus): 'ACTIVE' | 'INACTIVE' {
  return status.toUpperCase() as 'ACTIVE' | 'INACTIVE'
}

function queryString(params: MemberListParams): string {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.search) search.set('search', params.search)
  if (params.status) search.set('status', toStatus(params.status))
  return search.toString()
}

export const memberService = {
  async list(params: MemberListParams): Promise<MemberListResult> {
    const { data } = await apiClient.get<MemberListEnvelope>(
      `/members?${queryString(params)}`,
    )
    return {
      members: data.members.map(mapMember),
      pagination: data.pagination,
    }
  },

  async getById(id: string): Promise<MemberRecord> {
    const { data } = await apiClient.get<MemberEnvelope>(
      `/members/${encodeURIComponent(id)}`,
    )
    return mapMember(data.member)
  },

  async register(input: RegisterMemberInput): Promise<MemberRecord> {
    const body = {
      ...(input.partyId
        ? { partyId: input.partyId }
        : {
            party: {
              type: 'INDIVIDUAL',
              name: input.party?.name,
              phone: input.party?.phone,
              email: input.party?.email || undefined,
              address: input.party?.address,
            },
          }),
      membershipNumber: input.membershipNumber,
      gender: toGender(input.gender),
      registrationDate: input.registrationDate,
    }
    const { data } = await apiClient.post<MemberEnvelope>('/members', body)
    return mapMember(data.member)
  },

  async update(id: string, input: UpdateMemberInput): Promise<MemberRecord> {
    const { data } = await apiClient.patch<MemberEnvelope>(
      `/members/${encodeURIComponent(id)}`,
      {
        membershipNumber: input.membershipNumber,
        gender: toGender(input.gender),
        registrationDate: input.registrationDate,
      },
    )
    return mapMember(data.member)
  },

  async updateStatus(id: string, status: PartyStatus): Promise<MemberRecord> {
    const { data } = await apiClient.patch<MemberEnvelope>(
      `/members/${encodeURIComponent(id)}/status`,
      { status: toStatus(status) },
    )
    return mapMember(data.member)
  },

  async listEligibleParties(): Promise<Party[]> {
    const parties = await partyService.listActiveIndividuals()
    const limit = 100
    const firstPage = await apiClient.get<MemberListEnvelope>(
      `/members?page=1&limit=${limit}`,
    )
    const registeredPartyIds = new Set(
      firstPage.data.members.map((member) => member.partyId),
    )
    for (let page = 2; page <= firstPage.data.pagination.totalPages; page += 1) {
      const { data } = await apiClient.get<MemberListEnvelope>(
        `/members?page=${page}&limit=${limit}`,
      )
      data.members.forEach((member) => registeredPartyIds.add(member.partyId))
    }

    return parties.filter((party) => !registeredPartyIds.has(party.id))
  },

  async hasPartyMember(partyId: string): Promise<boolean> {
    const limit = 100
    let totalPages = 1
    for (let page = 1; page <= totalPages; page += 1) {
      const { data } = await apiClient.get<MemberListEnvelope>(
        `/members?page=${page}&limit=${limit}`,
      )
      if (data.members.some((member) => member.partyId === partyId)) return true
      totalPages = data.pagination.totalPages
    }
    return false
  },
}
