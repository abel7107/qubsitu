import { describe, it, expect, vi, beforeEach } from 'vitest'
import { partyService } from './partyService'
import { partyRepository } from '../repositories/partyRepository'

vi.mock('../repositories/partyRepository', () => ({
  partyRepository: {
    create: vi.fn(),
    findById: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  },
}))

type MockFn = ReturnType<typeof vi.fn>
const mockCreate = partyRepository.create as unknown as MockFn
const mockFindById = partyRepository.findById as unknown as MockFn
const mockFindMany = partyRepository.findMany as unknown as MockFn
const mockUpdate = partyRepository.update as unknown as MockFn

const baseParty = {
  id: 'party_1',
  type: 'ORGANIZATION' as const,
  name: 'Acme',
  phone: '0700000000',
  email: null,
  address: '12 Main St',
  contactPerson: null,
  status: 'ACTIVE' as const,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('partyService.create', () => {
  it('creates an organization party with optional fields', async () => {
    mockCreate.mockResolvedValue(baseParty)

    const result = await partyService.create({
      type: 'ORGANIZATION',
      name: 'Acme',
      phone: '0700000000',
      address: '12 Main St',
      contactPerson: 'Jane Doe',
    })

    expect(mockCreate).toHaveBeenCalledWith({
      type: 'ORGANIZATION',
      name: 'Acme',
      phone: '0700000000',
      email: null,
      address: '12 Main St',
      contactPerson: 'Jane Doe',
    })
    expect(result).toEqual(baseParty)
  })

  it('creates an individual party without a contact person', async () => {
    mockCreate.mockResolvedValue({ ...baseParty, type: 'INDIVIDUAL' })

    await partyService.create({
      type: 'INDIVIDUAL',
      name: 'John',
      phone: '0700000001',
      address: '13 Main St',
    })

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'INDIVIDUAL', contactPerson: null }),
    )
  })

  it('rejects an individual party with a contact person', async () => {
    await expect(
      partyService.create({
        type: 'INDIVIDUAL',
        name: 'John',
        phone: '0700000001',
        address: '13 Main St',
        contactPerson: 'Jane',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Individual parties must not have a contact person',
    })
    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('maps unique constraint errors to 409', async () => {
    mockCreate.mockRejectedValue({ code: 'P2002' })

    await expect(
      partyService.create({
        type: 'INDIVIDUAL',
        name: 'John',
        phone: '0700000001',
        address: '13 Main St',
      }),
    ).rejects.toMatchObject({ statusCode: 409 })
  })
})

describe('partyService.list', () => {
  it('returns paginated parties', async () => {
    mockFindMany.mockResolvedValue({ items: [baseParty], total: 41 })

    const result = await partyService.list({ page: 2, limit: 20, search: 'acme' })

    expect(mockFindMany).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      search: 'acme',
      type: undefined,
      status: undefined,
    })
    expect(result.pagination).toEqual({ page: 2, limit: 20, total: 41, totalPages: 3 })
  })
})

describe('partyService.getById', () => {
  it('returns the party when found', async () => {
    mockFindById.mockResolvedValue(baseParty)
    await expect(partyService.getById('party_1')).resolves.toEqual(baseParty)
  })

  it('throws 404 when not found', async () => {
    mockFindById.mockResolvedValue(null)
    await expect(partyService.getById('missing')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Party not found',
    })
  })
})

describe('partyService.update', () => {
  it('updates provided fields', async () => {
    mockFindById.mockResolvedValue(baseParty)
    mockUpdate.mockResolvedValue({ ...baseParty, name: 'Updated' })

    const result = await partyService.update('party_1', { name: 'Updated' })

    expect(mockUpdate).toHaveBeenCalledWith('party_1', { name: 'Updated' })
    expect(result.name).toBe('Updated')
  })

  it('throws 404 when party does not exist', async () => {
    mockFindById.mockResolvedValue(null)

    await expect(partyService.update('missing', { name: 'Updated' })).rejects.toMatchObject({
      statusCode: 404,
    })
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('rejects setting contact person on an individual party', async () => {
    mockFindById.mockResolvedValue({ ...baseParty, type: 'INDIVIDUAL' })

    await expect(
      partyService.update('party_1', { contactPerson: 'Jane' }),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Individual parties must not have a contact person',
    })
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('rejects changing an organization with a contact person to individual unless cleared', async () => {
    mockFindById.mockResolvedValue({ ...baseParty, contactPerson: 'Jane' })

    await expect(partyService.update('party_1', { type: 'INDIVIDUAL' })).rejects.toMatchObject({
      statusCode: 400,
    })

    mockUpdate.mockResolvedValue({ ...baseParty, type: 'INDIVIDUAL', contactPerson: null })
    await partyService.update('party_1', { type: 'INDIVIDUAL', contactPerson: null })
    expect(mockUpdate).toHaveBeenCalledWith('party_1', {
      type: 'INDIVIDUAL',
      contactPerson: null,
    })
  })

  it('maps missing record errors from Prisma to 404', async () => {
    mockFindById.mockResolvedValue(baseParty)
    mockUpdate.mockRejectedValue({ code: 'P2025' })

    await expect(partyService.update('party_1', { name: 'Updated' })).rejects.toMatchObject({
      statusCode: 404,
      message: 'Party not found',
    })
  })
})

describe('partyService.updateStatus', () => {
  it('updates only the party status', async () => {
    mockUpdate.mockResolvedValue({ ...baseParty, status: 'INACTIVE' })

    const result = await partyService.updateStatus('party_1', 'INACTIVE')

    expect(mockUpdate).toHaveBeenCalledWith('party_1', { status: 'INACTIVE' })
    expect(result.status).toBe('INACTIVE')
  })

  it('maps missing record errors from Prisma to 404', async () => {
    mockUpdate.mockRejectedValue({ code: 'P2025' })

    await expect(partyService.updateStatus('missing', 'INACTIVE')).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})
