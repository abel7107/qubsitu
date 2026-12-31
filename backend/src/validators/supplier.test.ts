import { describe, expect, it } from 'vitest'
import {
  createSupplierSchema,
  listSuppliersQuerySchema,
  updateSupplierSchema,
} from './supplier'

describe('createSupplierSchema', () => {
  const party = {
    type: 'ORGANIZATION',
    name: 'Supply Co-op',
    phone: '0700000000',
    address: 'Main Street',
  }

  it('accepts existing Party registration and new individual or organization Parties', () => {
    expect(createSupplierSchema.safeParse({ partyId: 'party_1' }).success).toBe(true)
    expect(createSupplierSchema.safeParse({ party }).success).toBe(true)
    expect(
      createSupplierSchema.safeParse({
        party: { ...party, type: 'INDIVIDUAL' },
      }).success,
    ).toBe(true)
  })

  it('requires exactly one Party registration method', () => {
    expect(createSupplierSchema.safeParse({}).success).toBe(false)
    expect(
      createSupplierSchema.safeParse({ partyId: 'party_1', party }).success,
    ).toBe(false)
  })

  it('rejects independent Supplier identity fields', () => {
    expect(
      createSupplierSchema.safeParse({
        partyId: 'party_1',
        name: 'Conflicting name',
      }).success,
    ).toBe(false)
    expect(
      updateSupplierSchema.safeParse({
        status: 'ACTIVE',
        phone: '0700000000',
      }).success,
    ).toBe(false)
  })

  it('rejects contact person data on an individual Party', () => {
    expect(
      createSupplierSchema.safeParse({
        party: {
          ...party,
          type: 'INDIVIDUAL',
          contactPerson: 'Alex',
        },
      }).success,
    ).toBe(false)
  })
})

describe('Supplier query and update schemas', () => {
  it('parses pagination, search, type and status filters', () => {
    expect(
      listSuppliersQuerySchema.parse({
        page: '2',
        limit: '10',
        search: 'Supply',
        type: 'ORGANIZATION',
        status: 'ACTIVE',
      }),
    ).toEqual({
      page: 2,
      limit: 10,
      search: 'Supply',
      type: 'ORGANIZATION',
      status: 'ACTIVE',
    })
  })

  it('allows supported status-only updates and rejects empty updates', () => {
    expect(updateSupplierSchema.safeParse({ status: 'INACTIVE' }).success).toBe(true)
    expect(updateSupplierSchema.safeParse({}).success).toBe(false)
  })
})
