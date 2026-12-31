import { createError } from '../middleware/error'
import { partyRepository } from '../repositories/partyRepository'
import type { Party } from '@prisma/client'
import type {
  CreatePartyInput,
  UpdatePartyInput,
  PartyStatus,
  ListPartiesQuery,
} from '../validators/party'

export interface PartyListResult {
  parties: Party[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

function rethrowPrismaError(err: unknown): never {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code?: string }).code
    if (code === 'P2002') {
      throw createError('Party conflicts with an existing record', 409)
    }
    if (code === 'P2025') {
      throw createError('Party not found', 404)
    }
  }
  throw err
}

function hasContactPerson(value: string | null | undefined): boolean {
  return value !== null && value !== undefined && value.trim() !== ''
}

export const partyService = {
  async create(input: CreatePartyInput): Promise<Party> {
    if (input.type === 'INDIVIDUAL' && hasContactPerson(input.contactPerson)) {
      throw createError('Individual parties must not have a contact person', 400)
    }

    const data = {
      type: input.type,
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      address: input.address,
      contactPerson: input.type === 'ORGANIZATION' ? (input.contactPerson ?? null) : null,
    }

    try {
      return await partyRepository.create(data)
    } catch (err) {
      rethrowPrismaError(err)
    }
  },

  async list(query: ListPartiesQuery): Promise<PartyListResult> {
    const { items, total } = await partyRepository.findMany({
      page: query.page,
      limit: query.limit,
      search: query.search,
      type: query.type,
      status: query.status,
    })

    return {
      parties: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string): Promise<Party> {
    const party = await partyRepository.findById(id)
    if (!party) {
      throw createError('Party not found', 404)
    }
    return party
  },

  async update(id: string, input: UpdatePartyInput): Promise<Party> {
    const existing = await partyRepository.findById(id)
    if (!existing) {
      throw createError('Party not found', 404)
    }

    const finalType = input.type ?? existing.type
    const finalContactPerson =
      input.contactPerson !== undefined ? input.contactPerson : existing.contactPerson

    if (finalType === 'INDIVIDUAL' && hasContactPerson(finalContactPerson)) {
      throw createError('Individual parties must not have a contact person', 400)
    }

    const data: {
      type?: UpdatePartyInput['type']
      name?: string
      phone?: string
      email?: string | null
      address?: string
      contactPerson?: string | null
    } = {}

    if (input.type !== undefined) data.type = input.type
    if (input.name !== undefined) data.name = input.name
    if (input.phone !== undefined) data.phone = input.phone
    if (input.email !== undefined) data.email = input.email
    if (input.address !== undefined) data.address = input.address
    if (finalType === 'INDIVIDUAL') {
      data.contactPerson = null
    } else if (input.contactPerson !== undefined) {
      data.contactPerson = input.contactPerson
    }

    try {
      return await partyRepository.update(id, data)
    } catch (err) {
      rethrowPrismaError(err)
    }
  },

  async updateStatus(id: string, status: PartyStatus): Promise<Party> {
    try {
      return await partyRepository.update(id, { status })
    } catch (err) {
      rethrowPrismaError(err)
    }
  },
}
