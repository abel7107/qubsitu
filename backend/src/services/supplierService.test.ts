import { beforeEach, describe, expect, it, vi } from 'vitest'
import { supplierRepository } from '../repositories/supplierRepository'
import { supplierService } from './supplierService'

vi.mock('../repositories/supplierRepository', () => ({
  supplierRepository: {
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
const mockTransaction = supplierRepository.transaction as unknown as MockFn
const mockFindPartyById = supplierRepository.findPartyById as unknown as MockFn
const mockFindByPartyId = supplierRepository.findByPartyId as unknown as MockFn
const mockCreateParty = supplierRepository.createParty as unknown as MockFn
const mockCreate = supplierRepository.create as unknown as MockFn
const mockFindMany = supplierRepository.findMany as unknown as MockFn
const mockFindById = supplierRepository.findById as unknown as MockFn
const mockUpdate = supplierRepository.update as unknown as MockFn

const tx = {}
const party = {
  id: 'party_1',
  type: 'INDIVIDUAL' as const,
  name: 'Alex Supplier',
  phone: '0700000000',
  email: null,
  address: 'Main Street',
  contactPerson: null,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}
const supplier = {
  id: 'supplier_1',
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
  mockCreate.mockResolvedValue(supplier)
})

describe('supplierService.register', () => {
  it('registers an existing active Party within a transaction', async () => {
    await expect(
      supplierService.register({ partyId: party.id }),
    ).resolves.toEqual(supplier)
    expect(mockTransaction).toHaveBeenCalledTimes(1)
    expect(mockCreateParty).not.toHaveBeenCalled()
    expect(mockCreate).toHaveBeenCalledWith(
      { party: { connect: { id: party.id } } },
      tx,
    )
  })

  it('creates a new organization Party and Supplier in one transaction', async () => {
    const newParty = { ...party, id: 'party_new', type: 'ORGANIZATION' as const }
    mockCreateParty.mockResolvedValue(newParty)
    mockCreate.mockResolvedValue({
      ...supplier,
      partyId: newParty.id,
      party: newParty,
    })

    const result = await supplierService.register({
      party: {
        type: 'ORGANIZATION',
        name: 'Supply Co-op',
        phone: '0700000001',
        address: 'New Street',
        contactPerson: 'Sam',
      },
    })

    expect(result.party.type).toBe('ORGANIZATION')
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

  it('rejects inactive Parties and duplicate Supplier relationships', async () => {
    mockFindPartyById.mockResolvedValue({ ...party, status: 'INACTIVE' })
    await expect(
      supplierService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 400 })

    mockFindPartyById.mockResolvedValue(party)
    mockFindByPartyId.mockResolvedValue(supplier)
    await expect(
      supplierService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('maps concurrent unique constraint conflicts to HTTP 409', async () => {
    mockCreate.mockRejectedValue({ code: 'P2002' })
    await expect(
      supplierService.register({ partyId: party.id }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('propagates failures so new Party and Supplier creation can roll back', async () => {
    mockCreate.mockRejectedValue(new Error('Supplier creation failed'))
    await expect(
      supplierService.register({
        party: {
          type: 'INDIVIDUAL',
          name: 'New Supplier',
          phone: '0700000002',
          address: 'New Street',
        },
      }),
    ).rejects.toThrow('Supplier creation failed')
    expect(mockCreateParty).toHaveBeenCalled()
    expect(mockCreate).toHaveBeenCalled()
    expect(mockTransaction).toHaveBeenCalledTimes(1)
  })
})

describe('supplierService list, retrieval and updates', () => {
  it('passes search, pagination, status and Party type filters to the repository', async () => {
    mockFindMany.mockResolvedValue({ items: [supplier], total: 11 })
    const result = await supplierService.list({
      page: 2,
      limit: 10,
      search: 'Alex',
      status: 'ACTIVE',
      type: 'INDIVIDUAL',
    })
    expect(mockFindMany).toHaveBeenCalledWith({
      page: 2,
      limit: 10,
      search: 'Alex',
      status: 'ACTIVE',
      type: 'INDIVIDUAL',
    })
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 11, totalPages: 2 })
  })

  it('retrieves Supplier with Party and returns 404 when missing', async () => {
    mockFindById.mockResolvedValue(supplier)
    await expect(supplierService.getById(supplier.id)).resolves.toEqual(supplier)
    mockFindById.mockResolvedValue(null)
    await expect(supplierService.getById('missing')).rejects.toMatchObject({
      statusCode: 404,
    })
  })

  it('changes Supplier status only', async () => {
    mockUpdate.mockResolvedValue({ ...supplier, status: 'INACTIVE' })
    await supplierService.updateStatus(supplier.id, 'INACTIVE')
    expect(mockUpdate).toHaveBeenCalledWith(supplier.id, { status: 'INACTIVE' })
  })

  it('updates only supported Supplier relationship fields', async () => {
    mockUpdate.mockResolvedValue({ ...supplier, status: 'INACTIVE' })
    await supplierService.update(supplier.id, { status: 'INACTIVE' })
    expect(mockUpdate).toHaveBeenCalledWith(supplier.id, { status: 'INACTIVE' })
  })
})
