import { beforeEach, describe, expect, it, vi } from 'vitest'
import { customerRepository } from '../repositories/customerRepository'
import { customerService } from './customerService'

vi.mock('../repositories/customerRepository', () => ({
  customerRepository: {
    transaction: vi.fn(),
    findPartyById: vi.fn(),
    findByPartyId: vi.fn(),
    createParty: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockTransaction = customerRepository.transaction as unknown as MockFn
const mockFindPartyById = customerRepository.findPartyById as unknown as MockFn
const mockFindByPartyId = customerRepository.findByPartyId as unknown as MockFn
const mockCreateParty = customerRepository.createParty as unknown as MockFn
const mockCreate = customerRepository.create as unknown as MockFn
const mockFindMany = customerRepository.findMany as unknown as MockFn
const mockFindById = customerRepository.findById as unknown as MockFn
const mockUpdate = customerRepository.update as unknown as MockFn

const tx = {}
const party = {
  id: 'party_1',
  type: 'INDIVIDUAL' as const,
  name: 'Alex Customer',
  phone: '0700000000',
  email: null,
  address: 'Main Street',
  contactPerson: null,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  member: null,
}
const customer = {
  id: 'customer_1',
  partyId: party.id,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  party,
}

beforeEach(() => {
  vi.clearAllMocks()
  mockTransaction.mockImplementation((work: (transaction: typeof tx) => Promise<unknown>) =>
    work(tx),
  )
  mockFindPartyById.mockResolvedValue(party)
  mockFindByPartyId.mockResolvedValue(null)
  mockCreate.mockResolvedValue(customer)
})

describe('customerService.register', () => {
  it('registers an existing active Party within a transaction', async () => {
    await expect(
      customerService.register({ partyId: party.id }),
    ).resolves.toMatchObject({
      partyId: party.id,
      classification: 'NON_MEMBER',
    })

    expect(mockTransaction).toHaveBeenCalledTimes(1)
    expect(mockCreateParty).not.toHaveBeenCalled()
    expect(mockCreate).toHaveBeenCalledWith(
      { party: { connect: { id: party.id } } },
      tx,
    )
  })

  it('creates a new Party and Customer in one transaction', async () => {
    const newParty = { ...party, id: 'party_new', type: 'ORGANIZATION' as const }
    mockCreateParty.mockResolvedValue(newParty)
    mockCreate.mockResolvedValue({
      ...customer,
      partyId: newParty.id,
      party: newParty,
    })

    const result = await customerService.register({
      party: {
        type: 'ORGANIZATION',
        name: 'Market Co-op',
        phone: '0700000001',
        address: 'New Street',
        contactPerson: 'Sam',
      },
    })

    expect(result.partyId).toBe(newParty.id)
    expect(mockCreateParty).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'ORGANIZATION',
        contactPerson: 'Sam',
      }),
      tx,
    )
    expect(mockCreate).toHaveBeenCalledWith(
      { party: { connect: { id: newParty.id } } },
      tx,
    )
  })

  it('rejects inactive Parties and existing Customer relationships', async () => {
    mockFindPartyById.mockResolvedValue({ ...party, status: 'INACTIVE' })
    await expect(
      customerService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 400 })

    mockFindPartyById.mockResolvedValue(party)
    mockFindByPartyId.mockResolvedValue(customer)
    await expect(
      customerService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('converts unique constraint errors into duplicate Customer conflicts', async () => {
    mockCreate.mockRejectedValue({ code: 'P2002' })
    await expect(
      customerService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('propagates registration failures so the transaction can roll back', async () => {
    mockCreate.mockRejectedValue(new Error('Customer creation failed'))
    await expect(
      customerService.register({
        party: {
          type: 'INDIVIDUAL',
          name: 'New Customer',
          phone: '0700000002',
          address: 'New Street',
        },
      }),
    ).rejects.toThrow('Customer creation failed')
    expect(mockCreateParty).toHaveBeenCalled()
    expect(mockCreate).toHaveBeenCalled()
    expect(mockTransaction).toHaveBeenCalledTimes(1)
  })
})

describe('customerService list, retrieval and updates', () => {
  it('passes search, pagination and classification filters to the repository', async () => {
    mockFindMany.mockResolvedValue({ items: [customer], total: 11 })
    const result = await customerService.list({
      page: 2,
      limit: 10,
      search: 'Alex',
      status: 'ACTIVE',
      classification: 'NON_MEMBER',
    })

    expect(mockFindMany).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      search: 'Alex',
      status: 'ACTIVE',
      classification: 'NON_MEMBER',
    })
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 11, totalPages: 2 })
    expect(result.customers[0].classification).toBe('NON_MEMBER')
  })

  it('classifies Members from relationship existence, regardless of Member status', async () => {
    const memberCustomer = {
      ...customer,
      party: { ...party, member: { id: 'member_1', status: 'INACTIVE' } },
    }
    mockFindById.mockResolvedValue(memberCustomer)
    await expect(customerService.getById(customer.id)).resolves.toMatchObject({
      classification: 'MEMBER',
    })
  })

  it('returns 404 for an unknown Customer', async () => {
    mockFindById.mockResolvedValue(null)
    await expect(customerService.getById('missing')).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('updates only Customer status and leaves Party/Member relationships untouched', async () => {
    mockUpdate.mockResolvedValue({ ...customer, status: 'INACTIVE' })
    await customerService.updateStatus(customer.id, 'INACTIVE')
    expect(mockUpdate).toHaveBeenCalledWith(customer.id, { status: 'INACTIVE' })
  })
})
