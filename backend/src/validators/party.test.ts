import { describe, it, expect } from 'vitest'
import {
  createPartySchema,
  updatePartySchema,
  updatePartyStatusSchema,
  listPartiesQuerySchema,
} from './party'

describe('createPartySchema', () => {
  it('accepts and trims a valid organization party', () => {
    const result = createPartySchema.parse({
      type: 'ORGANIZATION',
      name: '  Acme Cooperative  ',
      phone: '  0700000000  ',
      email: '  info@acme.test ',
      address: '  12 Main St  ',
      contactPerson: '  Jane Doe  ',
    })

    expect(result).toEqual({
      type: 'ORGANIZATION',
      name: 'Acme Cooperative',
      phone: '0700000000',
      email: 'info@acme.test',
      address: '12 Main St',
      contactPerson: 'Jane Doe',
    })
  })

  it('accepts an individual party without optional fields', () => {
    const result = createPartySchema.parse({
      type: 'INDIVIDUAL',
      name: 'John Doe',
      phone: '0700000001',
      address: '13 Main St',
    })

    expect(result.email).toBeUndefined()
    expect(result.contactPerson).toBeUndefined()
  })

  it('rejects an individual party with a contact person', () => {
    const result = createPartySchema.safeParse({
      type: 'INDIVIDUAL',
      name: 'John Doe',
      phone: '0700000001',
      address: '13 Main St',
      contactPerson: 'Jane Doe',
    })

    expect(result.success).toBe(false)
  })

  it('rejects missing required fields and whitespace-only values', () => {
    expect(createPartySchema.safeParse({}).success).toBe(false)
    expect(
      createPartySchema.safeParse({
        type: 'INDIVIDUAL',
        name: '   ',
        phone: '0700000001',
        address: '13 Main St',
      }).success,
    ).toBe(false)
    expect(
      createPartySchema.safeParse({
        type: 'INDIVIDUAL',
        name: 'John',
        phone: '',
        address: '13 Main St',
      }).success,
    ).toBe(false)
    expect(
      createPartySchema.safeParse({
        type: 'INDIVIDUAL',
        name: 'John',
        phone: '0700000001',
        address: '   ',
      }).success,
    ).toBe(false)
  })

  it('rejects an invalid email', () => {
    const result = createPartySchema.safeParse({
      type: 'INDIVIDUAL',
      name: 'John',
      phone: '0700000001',
      address: '13 Main St',
      email: 'not-an-email',
    })

    expect(result.success).toBe(false)
  })

  it('rejects an unsupported type', () => {
    const result = createPartySchema.safeParse({
      type: 'FARMER',
      name: 'John',
      phone: '0700000001',
      address: '13 Main St',
    })

    expect(result.success).toBe(false)
  })
})

describe('updatePartySchema', () => {
  it('accepts a partial update and trims values', () => {
    const result = updatePartySchema.parse({ name: '  New Name  ' })
    expect(result).toEqual({ name: 'New Name' })
  })

  it('allows clearing optional fields with null or empty string', () => {
    expect(updatePartySchema.parse({ email: '' }).email).toBeNull()
    expect(updatePartySchema.parse({ contactPerson: '' }).contactPerson).toBeNull()
    expect(updatePartySchema.parse({ email: null }).email).toBeNull()
  })

  it('rejects an individual party update with a contact person', () => {
    const result = updatePartySchema.safeParse({
      type: 'INDIVIDUAL',
      contactPerson: 'Jane Doe',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an empty update body', () => {
    expect(updatePartySchema.safeParse({}).success).toBe(false)
  })
})

describe('updatePartyStatusSchema', () => {
  it('accepts approved statuses and rejects others', () => {
    expect(updatePartyStatusSchema.safeParse({ status: 'ACTIVE' }).success).toBe(true)
    expect(updatePartyStatusSchema.safeParse({ status: 'INACTIVE' }).success).toBe(true)
    expect(updatePartyStatusSchema.safeParse({ status: 'DELETED' }).success).toBe(false)
  })
})

describe('listPartiesQuerySchema', () => {
  it('applies defaults and coerces pagination values', () => {
    expect(listPartiesQuerySchema.parse({})).toEqual({ page: 1, limit: 20 })
    expect(listPartiesQuerySchema.parse({ page: '2', limit: '50' })).toEqual({
      page: 2,
      limit: 50,
    })
  })

  it('rejects invalid pagination and allows search filters', () => {
    expect(listPartiesQuerySchema.safeParse({ page: '0' }).success).toBe(false)
    expect(listPartiesQuerySchema.safeParse({ page: '1000001' }).success).toBe(false)
    expect(listPartiesQuerySchema.safeParse({ limit: '500' }).success).toBe(false)
    const parsed = listPartiesQuerySchema.parse({
      search: '  john  ',
      type: 'INDIVIDUAL',
      status: 'ACTIVE',
    })
    expect(parsed.search).toBe('john')
  })
})
