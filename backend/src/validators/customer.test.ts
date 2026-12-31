import { describe, expect, it } from 'vitest'
import {
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema,
} from './customer'

describe('createCustomerSchema', () => {
  const party = {
    type: 'ORGANIZATION',
    name: 'Market Co-op',
    phone: '0700000000',
    address: 'Main Street',
  }

  it('accepts either an existing Party id or new Party information', () => {
    expect(createCustomerSchema.safeParse({ partyId: 'party_1' }).success).toBe(true)
    expect(createCustomerSchema.safeParse({ party }).success).toBe(true)
  })

  it('rejects missing or simultaneous Party registration methods', () => {
    expect(createCustomerSchema.safeParse({}).success).toBe(false)
    expect(
      createCustomerSchema.safeParse({ partyId: 'party_1', party }).success,
    ).toBe(false)
  })

  it('rejects contact person information for an individual', () => {
    expect(
      createCustomerSchema.safeParse({
        party: {
          ...party,
          type: 'INDIVIDUAL',
          contactPerson: 'Alex',
        },
      }).success,
    ).toBe(false)
  })
})

describe('Customer query and update schemas', () => {
  it('parses pagination, status and classification filters', () => {
    expect(
      listCustomersQuerySchema.parse({
        page: '2',
        limit: '10',
        search: 'Alex',
        status: 'ACTIVE',
        classification: 'MEMBER',
      }),
    ).toEqual({
      page: 2,
      limit: 10,
      search: 'Alex',
      status: 'ACTIVE',
      classification: 'MEMBER',
    })
  })

  it('allows only supported relationship fields on update', () => {
    expect(updateCustomerSchema.safeParse({ status: 'INACTIVE' }).success).toBe(true)
    expect(updateCustomerSchema.safeParse({}).success).toBe(false)
  })
})
