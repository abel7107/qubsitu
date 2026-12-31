import { createError } from '../middleware/error'
import { memberRepository } from '../repositories/memberRepository'
import type { MemberWithParty } from '../repositories/memberRepository'
import type {
  CreateMemberInput,
  ListMembersQuery,
  MemberStatus,
  UpdateMemberInput,
} from '../validators/member'

export interface MemberListResult {
  members: MemberWithParty[]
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
      throw createError('Member, membership number, or Customer relationship already exists', 409)
    }
    if (code === 'P2025') {
      throw createError('Member not found', 404)
    }
    if (code === 'P2003') {
      throw createError('Party not found', 404)
    }
  }
  throw err
}

export const memberService = {
  async register(input: CreateMemberInput): Promise<MemberWithParty> {
    if (Boolean(input.partyId) === Boolean(input.party)) {
      throw createError('Provide either partyId or party details, but not both', 400)
    }
    if (input.party && input.party.type !== 'INDIVIDUAL') {
      throw createError('Members must be associated with an individual Party', 400)
    }

    const membershipNumber = input.membershipNumber.trim()

    try {
      return await memberRepository.transaction(async (tx) => {
        if (await memberRepository.findByMembershipNumber(membershipNumber, tx)) {
          throw createError('Membership number already exists', 409)
        }

        let party
        if (input.partyId) {
          party = await memberRepository.findPartyById(input.partyId, tx)
          if (!party) throw createError('Party not found', 404)
          if (party.status !== 'ACTIVE') {
            throw createError('Inactive Parties cannot be registered as Members', 400)
          }
          if (party.type !== 'INDIVIDUAL') {
            throw createError('Members must be associated with an individual Party', 400)
          }
        } else {
          const partyInput = input.party
          if (!partyInput) throw createError('Party details are required', 400)
          party = await memberRepository.createParty(
            {
              type: 'INDIVIDUAL',
              name: partyInput.name,
              phone: partyInput.phone,
              email: partyInput.email ?? null,
              address: partyInput.address,
              contactPerson: null,
            },
            tx,
          )
        }

        if (await memberRepository.findByPartyId(party.id, tx)) {
          throw createError('Party is already registered as a Member', 409)
        }

        const member = await memberRepository.createMember(
          {
            party: { connect: { id: party.id } },
            membershipNumber,
            gender: input.gender,
            registrationDate: input.registrationDate,
          },
          tx,
        )
        await memberRepository.createCustomer(
          { party: { connect: { id: party.id } } },
          tx,
        )
        return member
      })
    } catch (err) {
      rethrowPrismaError(err)
    }
  },

  async list(query: ListMembersQuery): Promise<MemberListResult> {
    const { items, total } = await memberRepository.findMany({
      page: query.page,
      limit: query.limit,
      search: query.search,
      status: query.status,
    })

    return {
      members: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    }
  },

  async getById(id: string): Promise<MemberWithParty> {
    const member = await memberRepository.findById(id)
    if (!member) throw createError('Member not found', 404)
    return member
  },

  async update(id: string, input: UpdateMemberInput): Promise<MemberWithParty> {
    const data = {
      ...(input.membershipNumber !== undefined && {
        membershipNumber: input.membershipNumber.trim(),
      }),
      ...(input.gender !== undefined && { gender: input.gender }),
      ...(input.registrationDate !== undefined && { registrationDate: input.registrationDate }),
    }

    try {
      return await memberRepository.update(id, data)
    } catch (err) {
      rethrowPrismaError(err)
    }
  },

  async updateStatus(id: string, status: MemberStatus): Promise<MemberWithParty> {
    try {
      return await memberRepository.update(id, { status })
    } catch (err) {
      rethrowPrismaError(err)
    }
  },
}
