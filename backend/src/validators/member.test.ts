import { describe, expect, it } from 'vitest'
import { createMemberSchema, listMembersQuerySchema, updateMemberSchema } from './member'

describe('createMemberSchema', () => {
  const memberFields = {
    membershipNumber: '  M-100  ',
    gender: 'FEMALE',
    registrationDate: '2026-04-15',
  }

  it('accepts an existing Party registration and normalizes its values', () => {
    const result = createMemberSchema.parse({ ...memberFields, partyId: ' party_1 ' })
    expect(result).toEqual({
      partyId: 'party_1',
      membershipNumber: 'M-100',
      gender: 'FEMALE',
      registrationDate: new Date('2026-04-15T00:00:00.000Z'),
    })
  })

  it('accepts details for a new individual Party', () => {
    const result = createMemberSchema.parse({
      ...memberFields,
      party: {
        type: 'INDIVIDUAL',
        name: 'Alex Member',
        phone: '0700000000',
        address: '1 Main St',
      },
    })
    expect(result.party?.type).toBe('INDIVIDUAL')
  })

  it('rejects organization and ambiguous Party input', () => {
    expect(
      createMemberSchema.safeParse({
        ...memberFields,
        party: {
          type: 'ORGANIZATION',
          name: 'Co-op',
          phone: '0700000000',
          address: '1 Main St',
        },
      }).success,
    ).toBe(false)
    expect(createMemberSchema.safeParse(memberFields).success).toBe(false)
    expect(
      createMemberSchema.safeParse({
        ...memberFields,
        partyId: 'party_1',
        party: {
          type: 'INDIVIDUAL',
          name: 'Alex Member',
          phone: '0700000000',
          address: '1 Main St',
        },
      }).success,
    ).toBe(false)
  })

  it('rejects invalid gender and calendar dates', () => {
    expect(
      createMemberSchema.safeParse({
        ...memberFields,
        gender: 'UNKNOWN',
        partyId: 'party_1',
      }).success,
    ).toBe(false)
    expect(
      createMemberSchema.safeParse({
        ...memberFields,
        registrationDate: '2026-02-30',
        partyId: 'party_1',
      }).success,
    ).toBe(false)
  })
})

describe('updateMemberSchema', () => {
  it('requires at least one editable field and trims membership numbers', () => {
    expect(updateMemberSchema.safeParse({}).success).toBe(false)
    expect(updateMemberSchema.parse({ membershipNumber: ' M-100 ' })).toEqual({
      membershipNumber: 'M-100',
    })
  })
})

describe('listMembersQuerySchema', () => {
  it('applies pagination defaults and coerces query values', () => {
    expect(listMembersQuerySchema.parse({})).toEqual({ page: 1, limit: 20 })
    expect(listMembersQuerySchema.parse({ page: '2', limit: '50', status: 'ACTIVE' })).toEqual({
      page: 2,
      limit: 50,
      status: 'ACTIVE',
    })
  })

  it('rejects invalid pagination and statuses and trims search', () => {
    expect(listMembersQuerySchema.safeParse({ page: '0' }).success).toBe(false)
    expect(listMembersQuerySchema.safeParse({ limit: '101' }).success).toBe(false)
    expect(listMembersQuerySchema.safeParse({ status: 'DELETED' }).success).toBe(false)
    expect(listMembersQuerySchema.parse({ search: '  M-100  ' }).search).toBe('M-100')
  })
})
